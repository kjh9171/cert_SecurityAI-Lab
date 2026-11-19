/**
 * LLM 게이트웨이 (Phase 3) — LiteLLM 추상화의 TS/Next.js 구현체.
 *
 * 모든 외부 LLM 호출의 단일 진입점:
 *   1) maskPII — 고객사 IP/계정/내부 도메인/전화/주민번호를 결정론적 토큰으로 치환 후 전송
 *   2) Gemini (GOOGLE_GENERATIVE_AI_API_KEY) — 지수 백오프 재시도
 *   3) 로컬 모델 (OMODEPS_URL, OpenAI 호환 /v1/chat/completions) — 지연 없이 1회 시도
 *   4) 둘 다 실패/미설정 → source='none' 반환 (호출측에서 정적 fallback 처리)
 *
 * 우선순위 정책: 클라우드 우선, 단 실패 시 로컬로 graceful degrade.
 * 폐쇄망 납품 시 GOOGLE_GENERATIVE_AI_API_KEY 를 비우면 로컬 모델만 사용된다.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { maskPII } from '@/lib/grc/pii-mask';

export type LLMSource = 'gemini' | 'local-model' | 'none';

export interface LLMChatInput {
  system?: string;
  user: string;
  temperature?: number;
  /** true 이면 Gemini 에 responseMimeType=application/json 설정 */
  json?: boolean;
  /** Gemini 재시도 횟수 (기본 3) */
  maxRetries?: number;
  /** 재시도 백오프 기본 지연(ms). 테스트에서 0으로 낮출 수 있다. */
  retryBaseDelayMs?: number;
}

export interface LLMChatResult {
  text: string | null;
  source: LLMSource;
  piiMasked: boolean;
  attempts: number;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

export async function llmChat(input: LLMChatInput): Promise<LLMChatResult> {
  const { system, user, temperature = 0.4, json = false, maxRetries = 3, retryBaseDelayMs = 1000 } = input;

  const maskedUser = maskPII(user, 15000);
  const maskedSystem = system ? maskPII(system, 4000) : null;
  const piiMasked = maskedUser.hits.length > 0 || (maskedSystem?.hits.length ?? 0) > 0;

  // 1) Gemini
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    let attempts = 0;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      attempts += 1;
      try {
        const model = genAI.getGenerativeModel({
          model: 'gemini-2.0-flash',
          generationConfig: {
            temperature,
            ...(json ? { responseMimeType: 'application/json' } : {}),
          },
        });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: maskedUser.masked }] }],
          ...(maskedSystem
            ? { systemInstruction: { role: 'system', parts: [{ text: maskedSystem.masked }] } }
            : {}),
        });
        const text = result.response.text();
        return { text, source: 'gemini', piiMasked, attempts };
      } catch (error) {
        if (attempt < maxRetries) {
          const backoffMs = Math.min(retryBaseDelayMs * Math.pow(2, attempt) + Math.random() * retryBaseDelayMs, 8000);
          console.warn(`llmChat(gemini) retry ${attempt + 1}/${maxRetries} after ${Math.round(backoffMs)}ms:`, error);
          await delay(backoffMs);
        } else {
          console.error('llmChat(gemini) exhausted retries:', error);
        }
      }
    }
    // 지수 백오프 소진 → 로컬 모델로 degrade 시도
  }

  // 2) 로컬 모델 (OMODEPS, OpenAI 호환) — 120초 타임아웃 (행 방지, 실패 시 graceful 폴백)
  // OMODEPS_URL는 루트(http://host:1235) 또는 /v1까지 허용 — 어느 쪽이든 /v1/chat/completions로 정규화
  const rawBase = process.env.OMODEPS_URL?.replace(/\/+$/, '').replace(/\/v1$/i, '');
  if (rawBase) {
    const base = rawBase;
    try {
      const res = await fetch(`${base}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OMODEPS_MODEL || 'local',
          messages: [
            ...(maskedSystem ? [{ role: 'system', content: maskedSystem.masked }] : []),
            { role: 'user', content: maskedUser.masked },
          ],
          temperature,
          stream: false,
        }),
        signal: AbortSignal.timeout(120000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.error) {
        throw new Error(`Local model error: ${res.status} ${data?.error ?? ''}`.trim());
      }
      const text: string | null = data?.choices?.[0]?.message?.content ?? null;
      return { text, source: 'local-model', piiMasked, attempts: 1 };
    } catch (error) {
      console.error('llmChat(local-model) failed:', error);
    }
  }

  // 3) 사용 가능한 provider 없음
  return { text: null, source: 'none', piiMasked, attempts: 0 };
}

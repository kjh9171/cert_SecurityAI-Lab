/**
 * 증적 비전 분석 — 로컬 비전 모델로 캡처/스캔 이미지에서 텍스트를 추출하고
 * 관련 ISMS-P 통제항목을 제안한다 (OCR/자동 태깅).
 *
 * 원칙:
 *  - 외부 전송 없음 (LM Studio). 이미지는 base64로 로컬 모델에만 전달된다.
 *  - 모델이 제안한 코드는 반드시 compliance_controls(ISMSControl) 마스터에 존재하는 것만 허용 (환각 방지).
 *  - 모델 실패 시에도 추출 텍스트로 하이브리드 검색하여 제안 코드를 구성한다.
 */

import { cleanJson } from '@/lib/ai';
import prisma from '@/lib/prisma';
import { retrieveControlsHybrid } from '@/lib/grc/hybrid-retrieval';

export interface VisionReviewResult {
  extractedText: string;
  summary: string;
  aiReviewComment: string;
  suggestedControlCodes: string[];
  source: 'local-model' | 'none';
}

export interface VisionReviewInput {
  base64: string;
  mimeType: string;
}

const VISION_PROMPT = `너는 ISMS-P 심사 증적 검토 전문가다.
이 이미지는 ISMS-P 인증심사 제출용 증적 캡처/스크린샷/스캔본이다.

1) 이미지에 보이는 모든 텍스트를 한국어 원문 그대로 추출하라.
2) 문서 성격을 1~2문장으로 요약하라.
3) 이 증적이 어떤 통제항목 코드(예: 2.5.1)와 관련될 수 있는지 추정하라.

다음 JSON만 반환하라 (마크다운 금지):
{
  "extractedText": "<이미지 전체 텍스트>",
  "summary": "<한국어 1~2문장>",
  "controlHints": ["<코드>"]
}`;

export function parseVisionResponse(raw: string): { extractedText: string; summary: string; controlHints: string[] } {
  try {
    const parsed = JSON.parse(cleanJson(raw)) as Record<string, unknown>;
    const extractedText = typeof parsed.extractedText === 'string' ? parsed.extractedText.trim() : '';
    const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
    const hints = Array.isArray(parsed.controlHints)
      ? parsed.controlHints.filter((h): h is string => typeof h === 'string' && /^\d+(\.\d+)+$/.test(h.trim())).map((h) => h.trim())
      : [];
    return { extractedText, summary, controlHints: Array.from(new Set(hints)).slice(0, 10) };
  } catch {
    // JSON 파싱 실패 — raw 텍스트 자체를 추출 텍스트로 사용
    const text = raw.trim().slice(0, 6000);
    return { extractedText: text, summary: '', controlHints: [] };
  }
}

/** 마스터에 존재하는 코드만 통과 (환각 방지) */
export async function validateControlCodes(hints: string[]): Promise<string[]> {
  if (hints.length === 0) return [];
  const found = await prisma.iSMSControl.findMany({
    where: { code: { in: hints } },
    select: { code: true },
  });
  return found.map((f) => f.code);
}

export async function reviewEvidenceVision(input: VisionReviewInput): Promise<VisionReviewResult> {
  const rawBase = process.env.OMODEPS_URL?.replace(/\/+$/, '').replace(/\/v1$/i, '');
  const model = process.env.OMODEPS_VISION_MODEL ?? process.env.OMODEPS_MODEL ?? 'google/gemma-4-e4b';
  if (!rawBase) {
    return { extractedText: '', summary: '', aiReviewComment: '로컬 비전 모델이 설정되지 않았습니다.', suggestedControlCodes: [], source: 'none' };
  }

  let content = '';
  try {
    const res = await fetch(`${rawBase}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 1500,
        stream: false,
        messages: [
          { role: 'system', content: 'You are an ISMS-P audit evidence reviewer. Output ONLY valid JSON.' },
          {
            role: 'user',
            content: [
              { type: 'text', text: VISION_PROMPT },
              { type: 'image_url', image_url: { url: `data:${input.mimeType};base64,${input.base64}` } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(180000), // 비전 추론은 ~30~60초 소요
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.error) {
      throw new Error(`Vision model error: ${res.status} ${data?.error ?? ''}`.trim());
    }
    content = data?.choices?.[0]?.message?.content ?? '';
  } catch (e) {
    console.error('vision review failed:', e);
    return {
      extractedText: '',
      summary: '',
      aiReviewComment: '비전 모델 호출에 실패했습니다. 텍스트를 직접 입력해 주세요.',
      suggestedControlCodes: [],
      source: 'none',
    };
  }

  const parsed = parseVisionResponse(content);

  // 1차: 모델 제안 코드 검증. 비어있으면 하이브리드 검색으로 보강
  let suggested = await validateControlCodes(parsed.controlHints);
  if (suggested.length === 0 && parsed.extractedText) {
    try {
      const retrieved = await retrieveControlsHybrid(parsed.extractedText.slice(0, 3000), { limit: 4, minScore: 2 });
      suggested = retrieved.map((c) => c.code);
    } catch (e) {
      console.error('vision fallback retrieval failed:', e);
    }
  }

  const aiReviewComment = [
    'AI 비전 검토 완료 — 제출 전 담당자 확인 필요',
    parsed.summary ? `요약: ${parsed.summary}` : '',
    suggested.length > 0 ? `관련 통제항목 제안: ${suggested.join(', ')}` : '관련 통제항목 제안 없음',
  ].filter(Boolean).join('\n');

  return {
    extractedText: parsed.extractedText,
    summary: parsed.summary,
    aiReviewComment,
    suggestedControlCodes: suggested,
    source: 'local-model',
  };
}

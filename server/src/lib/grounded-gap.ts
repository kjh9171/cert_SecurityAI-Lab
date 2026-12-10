/**
 * Grounded Compliance GAP 판정 서비스.
 *
 * 명세 §Mandatory 원칙: 컴플라이언스 판정은 단일 프롬프트 추론을 금지하고,
 * 반드시 검색된 통제항목 근거만으로 판정하며, 판정 결과에 인용(citation)을 포함한다.
 * 아래 계약을 강제한다:
 *   1) Retrieve — 질의 컨텍스트로 ISMS-P 통제항목을 검색 (없으면 판정 거부)
 *   2) Ground  — 검색 근거만 프롬프트에 주입
 *   3) Cite    — 응답의 인용은 검색된 코드만 허용 (LLM이 지어낸 코드는 폐기)
 *   4) Audit   — AIUsageLog에 테넌트/인용코드 기록 (실패해도 판정은 유지)
 */

import { prisma } from './prisma.js';
import { cleanJson } from './ai.js';
import { maskPII } from './pii-mask.js';
import { buildExcerpt, type ScoredControl } from './retrieval.js';
import { retrieveControlsHybrid } from './hybrid-retrieval.js';
import { llmChat } from './llm-gateway.js';

export type GapStatus = 'COMPLIANT' | 'PARTIAL' | 'GAP' | 'INSUFFICIENT_GROUNDING';
export type VerdictSource = 'gemini' | 'local-model' | 'fallback';

export interface GroundingCitation {
  controlCode: string;
  framework: 'ISMS-P';
  title: string;
  excerpt: string;
}

export interface GroundedVerdict {
  status: GapStatus;
  confidence: number;
  summary: string;
  gapReasons: string[];
  remediationActions: string[];
  evidenceRequired: string[];
  citations: GroundingCitation[];
  retrievedControls: string[];
  source: VerdictSource;
  piiMasked: boolean;
  maskedEntityCount: number;
}

export interface GroundedGapInput {
  /** 판단 대상 컨텍스트 (인터뷰 응답, 자산/설정 현황, 취약점 내역 등) */
  context: string;
  /** 사용자가 직접 지정한 통제항목 코드 (선택) */
  focusControlCodes?: string[];
  userId?: string | null;
}

const MAX_CONTEXT = 8000;

/** 검색된 통제항목으로부터 인용 목록 생성 — 근거는 항상 DB 원문을 사용. */
export function buildCitations(
  citedCodes: string[],
  retrieved: ScoredControl[],
): GroundingCitation[] {
  const byCode = new Map(retrieved.map((c) => [c.code, c]));
  const unique = Array.from(new Set(citedCodes.map((c) => String(c).trim())));
  const out: GroundingCitation[] = [];
  for (const code of unique) {
    const control = byCode.get(code);
    if (!control) continue; // LLM이 지어낸 인용 폐기
    out.push({
      controlCode: control.code,
      framework: 'ISMS-P',
      title: control.title,
      excerpt: buildExcerpt(control),
    });
  }
  return out;
}

export const VERDICT_JSON_SCHEMA = `{
  "status": "COMPLIANT" | "PARTIAL" | "GAP" | "INSUFFICIENT_GROUNDING",
  "confidence": 0-100,
  "summary": "<Korean 2-3 sentence judgment summary>",
  "gapReasons": ["<Korean>"],
  "remediationActions": ["<Korean, concrete>"],
  "evidenceRequired": ["<Korean, specific evidence documents/artifacts>"],
  "citations": ["<control_code from the provided list only>"]
}`;

export function buildGroundedPrompt(context: string, retrieved: ScoredControl[]): string {
  const basis = retrieved
    .map((c) =>
      [
        `### ${c.code} — ${c.title}`,
        `- 분류: ${c.domain} / ${c.area} (${c.ismsDomain ?? 'MANAGEMENT'})`,
        `- 요구사항: ${buildExcerpt(c, 500)}`,
      ].join('\n'),
    )
    .join('\n\n');

  return `당신은 KISA ISMS-P 인증심사 수석 컨설턴트입니다.
아래 [검색된 통제항목]에 제시된 근거만을 법령/기준의 근거로 사용할 수 있습니다.
근거에 없는 법령·기준을 인용하거나 추론으로 판정하지 마십시오.
판정이 어려우면 status를 "INSUFFICIENT_GROUNDING"으로 반환하십시오.
citations 배열에는 반드시 아래 제공된 통제항목 코드만 포함하십시오.

[검색된 통제항목]
${basis}

[판단 대상 컨텍스트]
${context}

위 근거만으로 현황을 분류하고, 다음 JSON만 반환하십시오 (마크다운/코드펜스 금지):
${VERDICT_JSON_SCHEMA}`;
}

interface RawVerdict {
  status?: unknown;
  confidence?: unknown;
  summary?: unknown;
  gapReasons?: unknown;
  remediationActions?: unknown;
  evidenceRequired?: unknown;
  citations?: unknown;
}

const VALID_STATUSES: GapStatus[] = ['COMPLIANT', 'PARTIAL', 'GAP', 'INSUFFICIENT_GROUNDING'];

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, 20);
}

export function parseRawVerdict(raw: RawVerdict): RawVerdict {
  return raw && typeof raw === 'object' ? raw : {};
}

/**
 * LLM 원시 응답을 GroundedVerdict로 정규화.
 * - 인용은 검색된 코드로만 필터링 (환각 인용 폐기)
 * - 유효 인용이 하나도 없으면 INSUFFICIENT_GROUNDING으로 강등
 */
export function normalizeVerdict(
  rawInput: unknown,
  retrieved: ScoredControl[],
  source: VerdictSource,
  piiMasked: boolean,
  maskedEntityCount: number,
): GroundedVerdict {
  const raw = parseRawVerdict(rawInput as RawVerdict);

  const requestedCitationCodes = asStringArray(raw.citations);
  const citations = buildCitations(requestedCitationCodes, retrieved);

  let status = VALID_STATUSES.includes(raw.status as GapStatus)
    ? (raw.status as GapStatus)
    : 'INSUFFICIENT_GROUNDING';

  let confidence = Number(raw.confidence);
  if (!Number.isFinite(confidence)) confidence = 0;
  confidence = Math.max(0, Math.min(100, Math.round(confidence)));

  if (citations.length === 0) {
    status = 'INSUFFICIENT_GROUNDING';
    confidence = Math.min(confidence, 30);
  }

  return {
    status,
    confidence,
    summary: typeof raw.summary === 'string' ? raw.summary.slice(0, 2000) : '근거 기반 판정에 실패했습니다.',
    gapReasons: asStringArray(raw.gapReasons),
    remediationActions: asStringArray(raw.remediationActions),
    evidenceRequired: asStringArray(raw.evidenceRequired),
    citations,
    retrievedControls: retrieved.map((c) => c.code),
    source,
    piiMasked,
    maskedEntityCount,
  };
}

function refusalVerdict(
  retrieved: ScoredControl[],
  source: VerdictSource,
  piiMasked: boolean,
  maskedEntityCount: number,
): GroundedVerdict {
  return {
    status: 'INSUFFICIENT_GROUNDING',
    confidence: 0,
    summary: '제공된 컨텍스트에서 관련 ISMS-P 통제항목을 찾을 수 없어 판정을 거부했습니다. 판단 대상에 대한 더 구체적인 현황(자산, 설정, 문서명 등)을 입력해 주세요.',
    gapReasons: [],
    remediationActions: [],
    evidenceRequired: [],
    citations: [],
    retrievedControls: retrieved.map((c) => c.code),
    source,
    piiMasked,
    maskedEntityCount,
  };
}

async function logUsage(input: {
  userId?: string | null;
  model: string;
  status: 'success' | 'failed';
  latencyMs: number;
}) {
  try {
    await prisma.aIUsageLog.create({
      data: {
        userId: input.userId ?? null,
        model: input.model,
        operation: 'gap_grounded_analysis',
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
        status: input.status,
        latencyMs: input.latencyMs,
      },
    });
  } catch (e) {
    // 감사 로그 실패는 판정 실패로 취급하지 않음
    console.error('AIUsageLog write failed (gap_grounded_analysis):', e);
  }
}

export async function groundedGapAnalysis(input: GroundedGapInput): Promise<GroundedVerdict> {
  const context = (input.context ?? '').trim();
  if (!context) {
    return {
      status: 'INSUFFICIENT_GROUNDING',
      confidence: 0,
      summary: '판단 대상 컨텍스트가 비어 있습니다.',
      gapReasons: [],
      remediationActions: [],
      evidenceRequired: [],
      citations: [],
      retrievedControls: [],
      source: 'fallback',
      piiMasked: false,
      maskedEntityCount: 0,
    };
  }

  const { masked, hits } = maskPII(context, MAX_CONTEXT);
  const piiMasked = hits.length > 0;
  const focusControlCodes = (input.focusControlCodes ?? [])
    .map((c) => String(c).trim())
    .filter((c) => /^\d+(\.\d+)+$/.test(c));

  const retrieved = await retrieveControlsHybrid(masked, { limit: 6, minScore: 3, focusControlCodes });

  if (retrieved.length === 0) {
    return refusalVerdict([], 'fallback', piiMasked, hits.length);
  }

  const prompt = buildGroundedPrompt(masked, retrieved);
  const started = Date.now();

  // LLM 게이트웨이: Gemini → 로컬 모델, PII 자동 마스킹
  const result = await llmChat({
    system: 'You are an ISMS-P compliance auditor. Output ONLY valid JSON.',
    user: prompt,
    temperature: 0.2,
    json: true,
    maxRetries: 2,
  });

  if (result.source !== 'none' && result.text) {
    try {
      const raw = JSON.parse(cleanJson(result.text));
      const verdictSource = result.source === 'gemini' ? 'gemini' : 'local-model';
      const verdict = normalizeVerdict(raw, retrieved, verdictSource, piiMasked, hits.length);
      await logUsage({
        userId: input.userId,
        model: result.source,
        status: 'success',
        latencyMs: Date.now() - started,
      });
      return verdict;
    } catch (e) {
      console.error(`Grounded GAP (${result.source}) parse/normalize failed:`, e);
      await logUsage({
        userId: input.userId,
        model: result.source,
        status: 'failed',
        latencyMs: Date.now() - started,
      });
    }
  } else {
    await logUsage({ userId: input.userId, model: 'none', status: 'failed', latencyMs: Date.now() - started });
  }

  // 3) LLM 미설정 — 검색 근거만 반환하고 수동 판정 유도 (INSUFFICIENT_GROUNDING 아님: 근거는 존재)
  return {
    status: 'INSUFFICIENT_GROUNDING',
    confidence: 0,
    summary: 'AI 모델이 설정되어 있지 않습니다. 검색된 통제항목 근거를 기반으로 담당자가 수동 판정해 주세요.',
    gapReasons: [],
    remediationActions: [],
    evidenceRequired: [buildExcerpt(retrieved[0], 200)],
    citations: buildCitations(retrieved.map((c) => c.code), retrieved),
    retrievedControls: retrieved.map((c) => c.code),
    source: 'fallback',
    piiMasked,
    maskedEntityCount: hits.length,
  };
}

/**
 * Phase 4 — 기업 프로파일 기반 정책 자동 생성.
 *
 * 흐름: 프로파일 정규화(이미 완료됨) → PII 마스킹 → 근거(ISMS-P 통제항목) 검색 →
 *       프롬프트에 근거 주입 → LLM 생성. LLM 불가 시 결정론적 템플릿(renderPolicyTemplate).
 * 정책 문서의 사실성보다 "구조·일관성"이 목표이며, 근거 코드는 검색된 목록으로만 인용하도록 강제한다.
 */

import { maskPII } from '@/lib/grc/pii-mask';
import { retrieveControlsHybrid } from '@/lib/grc/hybrid-retrieval';
import { llmChat } from '@/lib/llm/gateway';
import {
  POLICY_TYPES,
  renderPolicyTemplate,
  type CompanyProfile,
  type PolicyType,
} from './templates';

export interface GroundedRef {
  controlCode: string;
  title: string;
}

export interface PolicyGenerationResult {
  title: string;
  markdown: string;
  policyType: PolicyType;
  source: 'gemini' | 'local-model' | 'fallback';
  groundedControls: GroundedRef[];
  piiMasked: boolean;
  generatedAt: string;
}

/** LLM이 코드펜스로 감싸 반환한 경우 제거 */
export function stripCodeFences(text: string): string {
  let out = text.trim();
  const fence = out.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n?```$/i);
  if (fence) out = fence[1].trim();
  return out;
}

export function buildPolicyPrompt(
  policyType: PolicyType,
  profile: CompanyProfile,
  grounded: GroundedRef[],
): string {
  const spec = POLICY_TYPES[policyType];
  const profileJson = JSON.stringify(profile, null, 2);
  const grounding =
    grounded.length > 0
      ? grounded.map((g) => `- ${g.controlCode} — ${g.title}`).join('\n')
      : '(검색된 근거 없음 — 통제항목 코드를 임의로 인용하지 말 것)';

  return `당신은 KISA ISMS-P 인증 컨설턴트로서, 아래 기업 프로파일에 맞는 "${spec.title}" 초안을 작성합니다.

규칙:
1) 반드시 한국어로, 마크다운 형식으로 작성하십시오.
2) 섹션은 아래 목차 순서를 그대로 사용하십시오.
3) 관련 통제항목 인용은 아래 [근거] 목록의 코드만 사용하십시오. 근거에 없는 코드를 만들어내지 마십시오.
4) 프로파일에 없는 사실(인증, 예산, 계약업체명 등)은 만들지 말고, 필요한 경우 "담당자 지정 필요"처럼 비워두십시오.
5) 문서 마지막에 "AI가 생성한 초안 — 정보보호책임자 검토 필요" 고지를 넣으십시오.

[목차]
${spec.sections.map((s, i) => `${i + 1}. ${s}`).join('\n')}

[기업 프로파일]
${profileJson}

[근거 ISMS-P 통제항목]
${grounding}

위 규칙에 따라 "${spec.title}" 전체를 작성하십시오. 출력은 마크다운 본문만 (코드펜스 금지).`;
}

export interface GeneratePolicyInput {
  policyType: PolicyType;
  profile: CompanyProfile;
  userId?: string | null;
}

export async function generatePolicy(input: GeneratePolicyInput): Promise<PolicyGenerationResult> {
  const { policyType, profile } = input;
  const spec = POLICY_TYPES[policyType];
  const title = `${profile.companyName} ${spec.title}`;

  // 근거 검색 (임베딩 없이 키워드 기반) — 실패해도 생성은 진행
  let grounded: GroundedRef[] = [];
  try {
    const retrieved = await retrieveControlsHybrid(spec.retrievalQuery, { limit: 6, minScore: 2 });
    grounded = retrieved.map((c) => ({ controlCode: c.code, title: c.title }));
  } catch (e) {
    console.error('policy grounding retrieval failed:', e);
  }

  const { masked, hits } = maskPII(JSON.stringify(profile), 4000);
  const piiMasked = hits.length > 0;

  const result = await llmChat({
    system: 'You are a Korean ISMS-P compliance policy writer. Output the document body only, in markdown.',
    user: buildPolicyPrompt(policyType, JSON.parse(masked), grounded),
    temperature: 0.4,
    maxRetries: 2,
  });

  if (result.source !== 'none' && result.text) {
    return {
      title,
      markdown: stripCodeFences(result.text),
      policyType,
      source: result.source,
      groundedControls: grounded,
      piiMasked: piiMasked || result.piiMasked,
      generatedAt: new Date().toISOString(),
    };
  }

  return {
    title,
    markdown: renderPolicyTemplate(policyType, profile, grounded),
    policyType,
    source: 'fallback',
    groundedControls: grounded,
    piiMasked,
    generatedAt: new Date().toISOString(),
  };
}

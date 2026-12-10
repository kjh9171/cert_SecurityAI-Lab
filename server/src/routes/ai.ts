import { Hono } from 'hono';
import { meetsPlan } from '../lib/plan-guard.js';
import { sanitizeText } from '../lib/sanitize.js';
import { logActivity } from '../lib/activity.js';
import { groundedGapAnalysis } from '../lib/grounded-gap.js';
import { grcGroundedGapAnalysesTotal } from '../lib/metrics.js';
import { resolveWorkspace, WorkspaceError } from '../lib/tenancy.js';
import { llmChat } from '../lib/llm-gateway.js';
import { requireSession } from '../middleware/auth.js';

const ai = new Hono();

ai.use('*', requireSession);

const MAX_CONTEXT_CHARS = 8000;

/**
 * POST /api/ai/gap/grounded
 * Grounded(근거 기반) GAP 판정 — 검색된 ISMS-P 통제항목만을 근거로 status/citation을 반환.
 * 근거를 찾지 못하면 INSUFFICIENT_GROUNDING(판정 거부)을 반환한다.
 * Body: { context: string, focusControlCodes?: string[] }
 */
ai.post('/gap/grounded', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      403,
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 JSON 요청입니다.' }, 400);
  }

  const raw = body as Record<string, unknown>;
  const context = sanitizeText(typeof raw?.context === 'string' ? raw.context : '');
  const focusControlCodes = Array.isArray(raw?.focusControlCodes)
    ? raw.focusControlCodes
        .filter((c): c is string => typeof c === 'string')
        .map((c) => c.trim())
        .filter((c) => /^\d+(\.\d+)+$/.test(c))
        .slice(0, 20)
    : [];
  const organizationId =
    typeof raw?.organizationId === 'string' && raw.organizationId.trim() ? raw.organizationId.trim() : undefined;

  // 테넌시 가드: 조직을 지정하면 멤버십을 강제 검증 (Phase 2)
  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  if (!context.trim()) {
    return c.json({ message: '판단 대상 컨텍스트가 필요합니다.' }, 400);
  }
  if (context.length > MAX_CONTEXT_CHARS) {
    return c.json(
      { message: `컨텍스트는 최대 ${MAX_CONTEXT_CHARS}자까지 입력 가능합니다.` },
      400,
    );
  }

  try {
    grcGroundedGapAnalysesTotal.inc();
    const verdict = await groundedGapAnalysis({
      context,
      focusControlCodes,
      userId: user.id,
    });

    await logActivity({
      userId: user.id,
      type: 'GAP_UPDATE',
      action: 'AI 근거 기반 GAP 판정',
      target: `workspace=${workspace.organizationId ?? 'PERSONAL'} role=${workspace.role} status=${verdict.status} citations=${verdict.citations.map((citation) => citation.controlCode).join(',')}`,
    }).catch(() => {});

    return c.json({
      ...verdict,
      workspace: {
        organizationId: workspace.organizationId,
        organizationName: workspace.organizationName,
        role: workspace.role,
      },
    });
  } catch (error) {
    console.error('grounded gap analysis error:', error);
    return c.json(
      { message: '근거 기반 GAP 판정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' },
      500,
    );
  }
});

/**
 * POST /api/ai/gap-guide
 * GAP 통제항목 실무 가이드 생성 (LLM 게이트웨이 → 정적 fallback).
 * Body: { systemPrompt?: string, userQuery: string }
 */
ai.post('/gap-guide', async (c) => {
  const body = await c.req.json();
  const { systemPrompt, userQuery } = body;

  if (!userQuery) {
    return c.json({ message: '질문 내용이 필요합니다.' }, 400);
  }

  // 1) LLM 게이트웨이 (Gemini → 로컬 모델, PII 자동 마스킹)
  const result = await llmChat({
    system: systemPrompt || 'You are a helpful security compliance consultant. Answer in Korean.',
    user: userQuery,
    temperature: 0.7,
    maxRetries: 3,
  });

  if (result.source !== 'none' && result.text) {
    return c.json({ text: result.text, source: result.source });
  }

  // 2) 정적 fallback
  return c.json({
    text: generateFallbackGuide(userQuery),
    source: 'fallback',
  });
});

function generateFallbackGuide(userQuery: string): string {
  const codeMatch = userQuery.match(/통제항목 번호:\s*(\S+)/);
  const titleMatch = userQuery.match(/항목 제목:\s*(.+)/);
  const code = codeMatch?.[1] || 'INFOSEC-000';
  const title = titleMatch?.[1] || '보안 통제 항목';

  return '## [AI 추천] ' + title + ' (' + code + ') 통제 실무 가이드\n\n'
    + '### 5W1H 프레임워크\n'
    + '- **누가:** 정보보호 책임부서 지정 실무자\n'
    + '- **언제:** 반기 1회 이상 혹은 조직 개편 직후 수시\n'
    + '- **어디서:** 사내 보안 관리 KMS 또는 정보자산 관리대장\n'
    + '- **무엇을:** ' + title + ' 관련 시스템 및 프로세스 점검\n'
    + '- **왜:** 법적 컴플라이언스 요구사항 충족 및 보안 수준 유지\n'
    + '- **어떻게:** 점검 체크리스트에 의거하여 이행 현황을 기록하고 경영진 승인 절차를 완료\n\n'
    + '### 바로 사용 가능한 5W1H 통합 문단\n'
    + '> 정보보호 담당자는 반기 1회 이상 사내 보안 관리 시스템에서 ' + title + '에 대한 점검을 수행한다. 이는 법적 컴플라이언스 요구사항 충족 및 보안 수준 유지를 위함이며, 점검 체크리스트에 의거하여 이행 현황을 기록하고 경영진 승인 절차를 완료한다.\n\n'
    + '### 필수 증적자료 파일 목록\n'
    + '1. `[증적]_' + code.replace(/\./g, '_') + '_상반기_정기점검_결과보고서.pdf`\n'
    + '2. `[증적]_' + code.replace(/\./g, '_') + '_운영현황_작성자료.pdf`\n'
    + '3. `[증적]_' + code.replace(/\./g, '_') + '_업무인수인계_자산이관_기안문서.pdf`\n\n'
    + '---\n'
    + '*참고: AI 서버에 연결할 수 없어 기본 가이드가 제공되었습니다. API 키 또는 로컬 모델 엔드포인트가 설정되면 더 정밀한 컨설팅을 받으실 수 있습니다.*';
}

export default ai;

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import { sanitizeText } from '@/lib/sanitize';
import { logActivity } from '@/lib/activity';
import { groundedGapAnalysis } from '@/lib/grc/grounded-gap';
import { grcGroundedGapAnalysesTotal } from '@/lib/metrics';
import { resolveWorkspace, WorkspaceError } from '@/lib/grc/tenancy';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_CONTEXT_CHARS = 8000;

/**
 * POST /api/ai/gap/grounded
 * Grounded(근거 기반) GAP 판정 — 검색된 ISMS-P 통제항목만을 근거로 status/citation을 반환.
 * 근거를 찾지 못하면 INSUFFICIENT_GROUNDING(판정 거부)을 반환한다.
 * Body: { context: string, focusControlCodes?: string[] }
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json(
      { message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: '잘못된 JSON 요청입니다.' }, { status: 400 });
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
    workspace = await resolveWorkspace(session.user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    throw error;
  }

  if (!context.trim()) {
    return NextResponse.json({ message: '판단 대상 컨텍스트가 필요합니다.' }, { status: 400 });
  }
  if (context.length > MAX_CONTEXT_CHARS) {
    return NextResponse.json(
      { message: `컨텍스트는 최대 ${MAX_CONTEXT_CHARS}자까지 입력 가능합니다.` },
      { status: 400 },
    );
  }

  try {
    grcGroundedGapAnalysesTotal.inc();
    const verdict = await groundedGapAnalysis({
      context,
      focusControlCodes,
      userId: session.user.id,
    });

    await logActivity({
      userId: session.user.id,
      type: 'GAP_UPDATE',
      action: 'AI 근거 기반 GAP 판정',
      target: `workspace=${workspace.organizationId ?? 'PERSONAL'} role=${workspace.role} status=${verdict.status} citations=${verdict.citations.map((c) => c.controlCode).join(',')}`,
    }).catch(() => {});

    return NextResponse.json({
      ...verdict,
      workspace: {
        organizationId: workspace.organizationId,
        organizationName: workspace.organizationName,
        role: workspace.role,
      },
    });
  } catch (error) {
    console.error('grounded gap analysis error:', error);
    return NextResponse.json(
      { message: '근거 기반 GAP 판정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' },
      { status: 500 },
    );
  }
}

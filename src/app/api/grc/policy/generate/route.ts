import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { sanitizeText } from '@/lib/sanitize';
import { logActivity } from '@/lib/activity';
import { resolveWorkspace, WorkspaceError } from '@/lib/grc/tenancy';
import { isPolicyType, normalizeCompanyProfile } from '@/lib/grc/policy/templates';
import { generatePolicy } from '@/lib/grc/policy/generate';
import { grcPolicyGenerationsTotal } from '@/lib/metrics';

export const dynamic = 'force-dynamic';
export const maxDuration = 90;

/**
 * POST /api/grc/policy/generate
 * 기업 프로파일 기반 정책 초안 생성 (PRO).
 * Body: { policyType?: 'isms-policy' | 'privacy-policy' | 'internal-mgmt-plan',
 *         profile: { companyName: string, industry?, employeeCount?, ceoName?,
 *                    cloudStack?: string[], tools?: string[], dataCategories?: string[],
 *                    environment?: 'on-premise' | 'cloud' | 'hybrid' },
 *         save?: boolean, organizationId?: string }
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json(
      { message: '정책 자동 생성은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: '잘못된 JSON 요청입니다.' }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;

  // policyType 검증
  const policyType = raw.policyType ?? 'isms-policy';
  if (!isPolicyType(policyType)) {
    return NextResponse.json(
      { message: "policyType은 'isms-policy' | 'privacy-policy' | 'internal-mgmt-plan' 중 하나여야 합니다." },
      { status: 400 },
    );
  }

  // profile 검증 (sanitize + 정규화)
  const profileInput = raw.profile as Record<string, unknown> | undefined;
  if (!profileInput || typeof profileInput !== 'object') {
    return NextResponse.json({ message: 'profile 객체가 필요합니다.' }, { status: 400 });
  }
  const sanitizedProfile = Object.fromEntries(
    Object.entries(profileInput).map(([k, v]) => {
      if (typeof v === 'string') return [k, sanitizeText(v)];
      if (Array.isArray(v)) return [k, v.map((x) => (typeof x === 'string' ? sanitizeText(x) : x))];
      return [k, v];
    }),
  );
  const profile = normalizeCompanyProfile(sanitizedProfile);
  if (!profile) {
    return NextResponse.json({ message: 'profile.companyName이 필요합니다.' }, { status: 400 });
  }

  const wantsSave = raw.save === true;
  const organizationId =
    typeof raw.organizationId === 'string' && raw.organizationId.trim() ? raw.organizationId.trim() : undefined;

  // 테넌시 가드: 조직 지정 시 멤버십 강제 검증
  let workspace;
  try {
    workspace = await resolveWorkspace(session.user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    throw error;
  }

  try {
    const result = await generatePolicy({ policyType, profile, userId: session.user.id });
    grcPolicyGenerationsTotal.inc();

    let savedManualId: string | null = null;
    if (wantsSave) {
      const manual = await prisma.operationManual.create({
        data: {
          userId: session.user.id,
          organizationId: workspace.organizationId,
          title: result.title,
          domain: 'policy',
          area: policyType,
          content: result.markdown,
          status: 'draft',
          version: '1.0',
        },
      });
      await prisma.manualVersion.create({
        data: {
          manualId: manual.id,
          userId: session.user.id,
          title: manual.title,
          content: manual.content,
          version: '1.0',
          status: 'draft',
          domain: manual.domain,
          area: manual.area,
          changeLog: 'AI 자동 생성 (v1.0 초안)',
        },
      });
      savedManualId = manual.id;
    }

    await logActivity({
      userId: session.user.id,
      type: 'MANUAL_UPDATE',
      action: 'AI 정책 초안 생성',
      target: `workspace=${workspace.organizationId ?? 'PERSONAL'} type=${policyType} source=${result.source} saved=${savedManualId ?? 'no'}`,
    }).catch(() => {});

    return NextResponse.json({
      title: result.title,
      markdown: result.markdown,
      policyType: result.policyType,
      source: result.source,
      groundedControls: result.groundedControls,
      piiMasked: result.piiMasked,
      generatedAt: result.generatedAt,
      savedManualId,
      workspace: {
        organizationId: workspace.organizationId,
        role: workspace.role,
      },
    });
  } catch (error) {
    console.error('policy generation error:', error);
    return NextResponse.json(
      { message: '정책 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' },
      { status: 500 },
    );
  }
}

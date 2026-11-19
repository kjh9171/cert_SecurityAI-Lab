import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { sanitizeText } from '@/lib/sanitize';
import { logActivity } from '@/lib/activity';
import { resolveWorkspace, WorkspaceError, canWrite } from '@/lib/grc/tenancy';
import { evaluateRisk, DEFAULT_DOA } from '@/lib/grc/risk/engine';
import { grcRiskItemsCreatedTotal } from '@/lib/metrics';

export const dynamic = 'force-dynamic';

function itemsWhere(workspace: { userId: string; organizationId: string | null }) {
  return workspace.organizationId
    ? { organizationId: workspace.organizationId }
    : { userId: workspace.userId, organizationId: null };
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json(
      { message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(req.url);
  const organizationId = searchParams.get('organizationId') ?? undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(session.user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    throw error;
  }

  const items = await prisma.riskAssessmentItem.findMany({
    where: itemsWhere(workspace),
    orderBy: [{ status: 'asc' }, { dor: 'desc' }],
  });

  const summary = {
    total: items.length,
    exceedingDoA: items.filter((i) => i.dor > i.doa).length,
    critical: items.filter((i) => i.dor > i.doa * 2).length,
    open: items.filter((i) => i.status === 'OPEN').length,
  };

  return NextResponse.json({
    items,
    summary,
    workspace: { organizationId: workspace.organizationId, role: workspace.role },
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json(
      { message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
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
  const title = sanitizeText(typeof raw.title === 'string' ? raw.title : '').trim();
  if (!title) {
    return NextResponse.json({ message: 'title이 필요합니다.' }, { status: 400 });
  }

  // CIA/위협/취약점 범위 검증
  const ranges: Array<[string, number, number]> = [
    ['confidentiality', 1, 3],
    ['integrity', 1, 3],
    ['availability', 1, 3],
    ['threatLikelihood', 1, 5],
    ['vulnerabilitySeverity', 1, 5],
    ['doa', 1, 225],
  ];
  for (const [key, min, max] of ranges) {
    if (raw[key] === undefined) continue;
    const n = Number(raw[key]);
    if (!Number.isFinite(n) || n < min || n > max) {
      return NextResponse.json({ message: `${key}는 ${min}~${max} 사이의 숫자여야 합니다.` }, { status: 400 });
    }
  }

  const organizationId =
    typeof raw.organizationId === 'string' && raw.organizationId.trim() ? raw.organizationId.trim() : undefined;
  const assetId = typeof raw.assetId === 'string' && raw.assetId.trim() ? raw.assetId.trim() : undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(session.user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    throw error;
  }

  if (!canWrite(workspace)) {
    return NextResponse.json({ message: '위험평가 항목을 생성할 권한이 없습니다.' }, { status: 403 });
  }

  // 자산 소속 검증 (지정 시에만)
  if (assetId) {
    const asset = await prisma.asset.findFirst({
      where: workspace.organizationId
        ? { id: assetId, organizationId: workspace.organizationId }
        : { id: assetId, userId: session.user.id },
      select: { id: true },
    });
    if (!asset) {
      return NextResponse.json({ message: '지정한 자산을 찾을 수 없거나 워크스페이스 소속이 아닙니다.' }, { status: 404 });
    }
  }

  const evaluation = evaluateRisk({
    assetValue: raw.assetValue,
    confidentiality: raw.confidentiality ?? 1,
    integrity: raw.integrity ?? 1,
    availability: raw.availability ?? 1,
    threatLikelihood: raw.threatLikelihood ?? 1,
    vulnerabilitySeverity: raw.vulnerabilitySeverity ?? 1,
    doa: raw.doa ?? DEFAULT_DOA,
  });

  grcRiskItemsCreatedTotal.inc();
  const item = await prisma.riskAssessmentItem.create({
    data: {
      userId: session.user.id,
      organizationId: workspace.organizationId,
      assetId: assetId ?? null,
      title,
      category: sanitizeText(typeof raw.category === 'string' ? raw.category : '') || null,
      confidentiality: evaluation.confidentiality,
      integrity: evaluation.integrity,
      availability: evaluation.availability,
      assetValue: evaluation.assetValue,
      threatLikelihood: evaluation.threatLikelihood,
      vulnerabilitySeverity: evaluation.vulnerabilitySeverity,
      dor: evaluation.dor,
      doa: evaluation.doa,
      note: sanitizeText(typeof raw.note === 'string' ? raw.note : '') || null,
    },
  });

  await logActivity({
    userId: session.user.id,
    type: 'GAP_UPDATE',
    action: '위험평가 항목 생성',
    target: `workspace=${workspace.organizationId ?? 'PERSONAL'} dor=${item.dor} exceedsDoA=${evaluation.exceedsDoA}`,
  }).catch(() => {});

  return NextResponse.json(
    { item, evaluation, workspace: { organizationId: workspace.organizationId, role: workspace.role } },
    { status: 201 },
  );
}

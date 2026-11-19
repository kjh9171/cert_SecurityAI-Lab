import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { sanitizeText } from '@/lib/sanitize';
import { logActivity } from '@/lib/activity';
import { canWrite } from '@/lib/grc/tenancy';
import { evaluateRisk, resolveDoA } from '@/lib/grc/risk/engine';

export const dynamic = 'force-dynamic';

const STATUSES = new Set(['OPEN', 'MITIGATED', 'ACCEPTED', 'TRANSFERRED']);
const TREATMENTS = new Set(['AVOID', 'TRANSFER', 'MITIGATE', 'ACCEPT']);

async function loadItem(id: string) {
  return prisma.riskAssessmentItem.findUnique({ where: { id } });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const item = await loadItem(params.id);
  if (!item) {
    return NextResponse.json({ message: '항목을 찾을 수 없습니다.' }, { status: 404 });
  }

  // 소속 검증: 조직 항목이면 요청자가 그 조직 멤버인지 확인
  if (item.organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: item.organizationId, userId: session.user.id },
      select: { role: true },
    });
    const owned = membership
      ? null
      : await prisma.organization.findFirst({
          where: { id: item.organizationId, ownerId: session.user.id },
          select: { id: true },
        });
    const role = membership?.role ?? (owned ? 'OWNER' : null);
    if (!role) {
      return NextResponse.json({ message: '해당 항목에 접근할 수 없습니다.' }, { status: 403 });
    }
    if (!canWrite({ role })) {
      return NextResponse.json({ message: '수정 권한이 없습니다.' }, { status: 403 });
    }
  } else if (item.userId !== session.user.id) {
    return NextResponse.json({ message: '해당 항목에 접근할 수 없습니다.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: '잘못된 JSON 요청입니다.' }, { status: 400 });
  }
  const raw = (body ?? {}) as Record<string, unknown>;

  const data: Record<string, unknown> = {};

  if (raw.status !== undefined) {
    if (typeof raw.status !== 'string' || !STATUSES.has(raw.status)) {
      return NextResponse.json({ message: 'status는 OPEN|MITIGATED|ACCEPTED|TRANSFERRED 중 하나여야 합니다.' }, { status: 400 });
    }
    data.status = raw.status;
  }
  if (raw.treatment !== undefined) {
    if (raw.treatment === null) {
      data.treatment = null;
    } else if (typeof raw.treatment === 'string' && TREATMENTS.has(raw.treatment)) {
      data.treatment = raw.treatment;
    } else {
      return NextResponse.json({ message: 'treatment는 AVOID|TRANSFER|MITIGATE|ACCEPT 중 하나여야 합니다.' }, { status: 400 });
    }
  }
  if (raw.note !== undefined) {
    data.note = sanitizeText(typeof raw.note === 'string' ? raw.note : '') || null;
  }
  if (raw.assetId !== undefined) {
    const assetId = typeof raw.assetId === 'string' && raw.assetId.trim() ? raw.assetId.trim() : null;
    if (assetId) {
      const asset = await prisma.asset.findFirst({
        where: item.organizationId
          ? { id: assetId, organizationId: item.organizationId }
          : { id: assetId, userId: session.user.id },
        select: { id: true },
      });
      if (!asset) {
        return NextResponse.json({ message: '자산을 찾을 수 없거나 소속이 다릅니다.' }, { status: 404 });
      }
    }
    data.assetId = assetId;
  }

  // 위험 지표 재평가 (변경된 지표가 하나라도 있으면 DoR 재계산)
  const recomputeKeys = ['confidentiality', 'integrity', 'availability', 'assetValue', 'threatLikelihood', 'vulnerabilitySeverity', 'doa'];
  const hasRecompute = recomputeKeys.some((k) => raw[k] !== undefined);
  if (hasRecompute) {
    const validations: Array<[string, number, number]> = [
      ['confidentiality', 1, 3],
      ['integrity', 1, 3],
      ['availability', 1, 3],
      ['assetValue', 3, 9],
      ['threatLikelihood', 1, 5],
      ['vulnerabilitySeverity', 1, 5],
      ['doa', 1, 225],
    ];
    for (const [key, min, max] of validations) {
      if (raw[key] === undefined) continue;
      const n = Number(raw[key]);
      if (!Number.isFinite(n) || n < min || n > max) {
        return NextResponse.json({ message: `${key}는 ${min}~${max} 사이의 숫자여야 합니다.` }, { status: 400 });
      }
    }
    const evaluation = evaluateRisk({
      assetValue: raw.assetValue !== undefined ? raw.assetValue : item.assetValue,
      confidentiality: raw.confidentiality ?? item.confidentiality,
      integrity: raw.integrity ?? item.integrity,
      availability: raw.availability ?? item.availability,
      threatLikelihood: raw.threatLikelihood ?? item.threatLikelihood,
      vulnerabilitySeverity: raw.vulnerabilitySeverity ?? item.vulnerabilitySeverity,
      doa: resolveDoA({ doa: raw.doa ?? item.doa }),
    });
    data.confidentiality = evaluation.confidentiality;
    data.integrity = evaluation.integrity;
    data.availability = evaluation.availability;
    data.assetValue = evaluation.assetValue;
    data.threatLikelihood = evaluation.threatLikelihood;
    data.vulnerabilitySeverity = evaluation.vulnerabilitySeverity;
    data.dor = evaluation.dor;
    data.doa = evaluation.doa;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ message: '변경할 항목이 없습니다.' }, { status: 400 });
  }

  const updated = await prisma.riskAssessmentItem.update({ where: { id: item.id }, data });

  await logActivity({
    userId: session.user.id,
    type: 'GAP_UPDATE',
    action: '위험평가 항목 수정',
    target: `item=${item.id} status=${updated.status} dor=${updated.dor}`,
  }).catch(() => {});

  return NextResponse.json({ item: updated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const item = await loadItem(params.id);
  if (!item) {
    return NextResponse.json({ message: '항목을 찾을 수 없습니다.' }, { status: 404 });
  }

  if (item.organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: item.organizationId, userId: session.user.id, role: { in: ['OWNER', 'ADMIN'] } },
      select: { id: true },
    });
    const owned =
      membership ??
      (await prisma.organization.findFirst({
        where: { id: item.organizationId, ownerId: session.user.id },
        select: { id: true },
      }));
    if (!owned) {
      return NextResponse.json({ message: '조직 관리자만 삭제할 수 있습니다.' }, { status: 403 });
    }
  } else if (item.userId !== session.user.id) {
    return NextResponse.json({ message: '해당 항목에 접근할 수 없습니다.' }, { status: 403 });
  }

  await prisma.riskAssessmentItem.delete({ where: { id: item.id } });

  await logActivity({
    userId: session.user.id,
    type: 'GAP_UPDATE',
    action: '위험평가 항목 삭제',
    target: `item=${item.id}`,
  }).catch(() => {});

  return NextResponse.json({ success: true });
}

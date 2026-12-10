import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { sanitizeText } from '../lib/sanitize.js';
import { logActivity } from '../lib/activity.js';
import { resolveWorkspace, WorkspaceError, canWrite, type WorkspaceRole } from '../lib/tenancy.js';
import { evaluateRisk, resolveDoA, DEFAULT_DOA } from '../lib/risk-engine.js';
import { grcRiskItemsCreatedTotal } from '../lib/metrics.js';
import { requireSession } from '../middleware/auth.js';

const grcRisk = new Hono();

grcRisk.use('*', requireSession);

function itemsWhere(workspace: { userId: string; organizationId: string | null }) {
  return workspace.organizationId
    ? { organizationId: workspace.organizationId }
    : { userId: workspace.userId, organizationId: null };
}

const STATUSES = new Set(['OPEN', 'MITIGATED', 'ACCEPTED', 'TRANSFERRED']);
const TREATMENTS = new Set(['AVOID', 'TRANSFER', 'MITIGATE', 'ACCEPT']);

async function loadItem(id: string) {
  return prisma.riskAssessmentItem.findUnique({ where: { id } });
}

// GET /api/grc/risk
grcRisk.get('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      403,
    );
  }

  const organizationId = c.req.query('organizationId') ?? undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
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

  return c.json({
    items,
    summary,
    workspace: { organizationId: workspace.organizationId, role: workspace.role },
  });
});

// POST /api/grc/risk
grcRisk.post('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      403,
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 JSON 요청입니다.' }, 400);
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const title = sanitizeText(typeof raw.title === 'string' ? raw.title : '').trim();
  if (!title) {
    return c.json({ message: 'title이 필요합니다.' }, 400);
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
      return c.json({ message: `${key}는 ${min}~${max} 사이의 숫자여야 합니다.` }, 400);
    }
  }

  const organizationId =
    typeof raw.organizationId === 'string' && raw.organizationId.trim() ? raw.organizationId.trim() : undefined;
  const assetId = typeof raw.assetId === 'string' && raw.assetId.trim() ? raw.assetId.trim() : undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  if (!canWrite(workspace)) {
    return c.json({ message: '위험평가 항목을 생성할 권한이 없습니다.' }, 403);
  }

  // 자산 소속 검증 (지정 시에만)
  if (assetId) {
    const asset = await prisma.asset.findFirst({
      where: workspace.organizationId
        ? { id: assetId, organizationId: workspace.organizationId }
        : { id: assetId, userId: user.id },
      select: { id: true },
    });
    if (!asset) {
      return c.json({ message: '지정한 자산을 찾을 수 없거나 워크스페이스 소속이 아닙니다.' }, 404);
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
      userId: user.id,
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
    userId: user.id,
    type: 'GAP_UPDATE',
    action: '위험평가 항목 생성',
    target: `workspace=${workspace.organizationId ?? 'PERSONAL'} dor=${item.dor} exceedsDoA=${evaluation.exceedsDoA}`,
  }).catch(() => {});

  return c.json(
    { item, evaluation, workspace: { organizationId: workspace.organizationId, role: workspace.role } },
    201,
  );
});

// GET /api/grc/risk/:id
grcRisk.get('/:id', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      403,
    );
  }

  const item = await loadItem(c.req.param('id'));
  if (!item) {
    return c.json({ message: '항목을 찾을 수 없습니다.' }, 404);
  }

  // 소속 검증: 조직 항목이면 요청자가 그 조직 멤버(또는 소유자)인지 확인
  if (item.organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: item.organizationId, userId: user.id },
      select: { role: true },
    });
    const owned = membership
      ? null
      : await prisma.organization.findFirst({
          where: { id: item.organizationId, ownerId: user.id },
          select: { id: true },
        });
    if (!membership && !owned) {
      return c.json({ message: '해당 항목에 접근할 수 없습니다.' }, 403);
    }
  } else if (item.userId !== user.id) {
    return c.json({ message: '해당 항목에 접근할 수 없습니다.' }, 403);
  }

  return c.json({ item });
});

// PATCH /api/grc/risk/:id
grcRisk.patch('/:id', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  const item = await loadItem(c.req.param('id'));
  if (!item) {
    return c.json({ message: '항목을 찾을 수 없습니다.' }, 404);
  }

  // 소속 검증: 조직 항목이면 요청자가 그 조직 멤버인지 확인
  if (item.organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: item.organizationId, userId: user.id },
      select: { role: true },
    });
    const owned = membership
      ? null
      : await prisma.organization.findFirst({
          where: { id: item.organizationId, ownerId: user.id },
          select: { id: true },
        });
    const role = membership?.role ?? (owned ? 'OWNER' : null);
    if (!role) {
      return c.json({ message: '해당 항목에 접근할 수 없습니다.' }, 403);
    }
    if (!canWrite({ role: role as WorkspaceRole })) {
      return c.json({ message: '수정 권한이 없습니다.' }, 403);
    }
  } else if (item.userId !== user.id) {
    return c.json({ message: '해당 항목에 접근할 수 없습니다.' }, 403);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 JSON 요청입니다.' }, 400);
  }
  const raw = (body ?? {}) as Record<string, unknown>;

  const data: Record<string, unknown> = {};

  if (raw.status !== undefined) {
    if (typeof raw.status !== 'string' || !STATUSES.has(raw.status)) {
      return c.json({ message: 'status는 OPEN|MITIGATED|ACCEPTED|TRANSFERRED 중 하나여야 합니다.' }, 400);
    }
    data.status = raw.status;
  }
  if (raw.treatment !== undefined) {
    if (raw.treatment === null) {
      data.treatment = null;
    } else if (typeof raw.treatment === 'string' && TREATMENTS.has(raw.treatment)) {
      data.treatment = raw.treatment;
    } else {
      return c.json({ message: 'treatment는 AVOID|TRANSFER|MITIGATE|ACCEPT 중 하나여야 합니다.' }, 400);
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
          : { id: assetId, userId: user.id },
        select: { id: true },
      });
      if (!asset) {
        return c.json({ message: '자산을 찾을 수 없거나 소속이 다릅니다.' }, 404);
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
        return c.json({ message: `${key}는 ${min}~${max} 사이의 숫자여야 합니다.` }, 400);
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
    return c.json({ message: '변경할 항목이 없습니다.' }, 400);
  }

  const updated = await prisma.riskAssessmentItem.update({
    where: { id: item.id },
    data: data as Prisma.RiskAssessmentItemUpdateInput,
  });

  await logActivity({
    userId: user.id,
    type: 'GAP_UPDATE',
    action: '위험평가 항목 수정',
    target: `item=${item.id} status=${updated.status} dor=${updated.dor}`,
  }).catch(() => {});

  return c.json({ item: updated });
});

// DELETE /api/grc/risk/:id
grcRisk.delete('/:id', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '위험평가는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  const item = await loadItem(c.req.param('id'));
  if (!item) {
    return c.json({ message: '항목을 찾을 수 없습니다.' }, 404);
  }

  if (item.organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: item.organizationId, userId: user.id, role: { in: ['OWNER', 'ADMIN'] } },
      select: { id: true },
    });
    const owned =
      membership ??
      (await prisma.organization.findFirst({
        where: { id: item.organizationId, ownerId: user.id },
        select: { id: true },
      }));
    if (!owned) {
      return c.json({ message: '조직 관리자만 삭제할 수 있습니다.' }, 403);
    }
  } else if (item.userId !== user.id) {
    return c.json({ message: '해당 항목에 접근할 수 없습니다.' }, 403);
  }

  await prisma.riskAssessmentItem.delete({ where: { id: item.id } });

  await logActivity({
    userId: user.id,
    type: 'GAP_UPDATE',
    action: '위험평가 항목 삭제',
    target: `item=${item.id}`,
  }).catch(() => {});

  return c.json({ success: true });
});

export default grcRisk;

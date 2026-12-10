import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { logActivity } from '../lib/activity.js';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { sanitizeObject, sanitizeText } from '../lib/sanitize.js';
import { resolveWorkspace, WorkspaceError, canWrite } from '../lib/tenancy.js';
import { requireSession } from '../middleware/auth.js';

const gap = new Hono();

gap.use('*', requireSession);

// GET /api/gap
gap.get('/', async (c) => {
  const user = c.get('user');

  const year = parseInt(c.req.query('year') || String(new Date().getFullYear()));
  const compareYearParam = c.req.query('compareYear');
  const compareYear = compareYearParam ? parseInt(compareYearParam) : null;

  const userRole = user.role;
  // SessionUser 에는 company 가 없어 DB 에서 조회 (MANAGER 범위 필터에만 사용)
  let userCompany: string | null = null;
  if (userRole === 'MANAGER') {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { company: true },
    });
    userCompany = dbUser?.company ?? null;
  }
  let targetUserIds: string[] = [user.id];

  const [items] = await Promise.all([
    prisma.iSMSControl.findMany({
      orderBy: [{ domain: 'asc' }, { order: 'asc' }],
    }),
  ]);

  if (userRole === 'ADMIN') {
    targetUserIds = [];
  } else if (userRole === 'MANAGER' && userCompany) {
    const companyUsers = await prisma.user.findMany({
      where: { company: userCompany },
      select: { id: true },
    });
    targetUserIds = companyUsers.map(u => u.id);
  }

  const userIdFilter = targetUserIds.length === 0 ? {} : { userId: { in: targetUserIds } };

  // 조직 모드: 조직 소유 GapAnalysis만 반환 (멤버 개인 항목 열람 아님)
  let gapWhere: Prisma.GapAnalysisWhereInput = { ...userIdFilter, year };
  const organizationId = c.req.query('organizationId') ?? undefined;
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      if (ws.organizationId) gapWhere = { organizationId: ws.organizationId, year };
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  const compareWhere: Prisma.GapAnalysisWhereInput = organizationId
    ? { year: compareYear ?? undefined }
    : { ...userIdFilter, year: compareYear ?? undefined };
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      if (ws.organizationId) compareWhere.organizationId = ws.organizationId;
    } catch {
      /* 이미 검증된 조직 — 무시 */
    }
  }

  const [userGaps, compareGaps] = await Promise.all([
    prisma.gapAnalysis.findMany({ where: gapWhere }),
    compareYear && compareYear !== year
      ? prisma.gapAnalysis.findMany({
          where: compareWhere,
          select: { complianceItemId: true, year: true, status: true, operationStatus: true, score: true },
        })
      : Promise.resolve([]),
  ]);

  const gapMap = new Map(userGaps.map((g) => [g.complianceItemId, g]));
  const compareGapMap = compareYear && compareYear !== year
    ? new Map(compareGaps.map((g) => [g.complianceItemId, { year: g.year, status: g.status, operationStatus: g.operationStatus, score: g.score }]))
    : null;

  const result = items.map((item) => ({
    ...item,
    gap: gapMap.get(item.id) || null,
    compareGap: compareGapMap?.get(item.id) || null,
  }));

  return c.json({ items: result, year, compareYear });
});

// POST /api/gap
gap.post('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  const body = await c.req.json();
  const sanitizedBody = sanitizeObject(body);
  const { year: bodyYear } = sanitizedBody;
  const lockYear = bodyYear || new Date().getFullYear();

  // 최종 승인된 연도는 수정 불가
  const finalization = await prisma.yearAssessmentFinalization.findUnique({
    where: {
      userId_year: { userId: user.id, year: lockYear },
    },
  });
  if (finalization?.status === 'approved') {
    return c.json({ message: '최종 승인된 연도는 수정할 수 없습니다. 관리자에게 문의하세요.', locked: true }, 403);
  }
  const {
    complianceItemId, year, status,
    operationStatus, certType, operationDetail, relatedDocs, evidenceRecords,
    evidence, assessment, remediation, relatedEvidence, interviewee,
    managerName, reviewDate,
    organizationId: rawOrgId,
  } = sanitizedBody;

  let organizationId: string | null = null;
  if (typeof rawOrgId === 'string' && rawOrgId.trim()) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId: rawOrgId.trim() });
      if (!canWrite(ws)) {
        return c.json({ message: '조직 GAP 항목을 등록할 권한이 없습니다.' }, 403);
      }
      organizationId = ws.organizationId;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  if (!complianceItemId || !status) {
    return c.json({ message: '필수 항목이 누락되었습니다.' }, 400);
  }

  const targetYear = year || new Date().getFullYear();
  const score = status === 'Y' ? 100 : status === 'P' ? 50 : status === 'N' ? 0 : 0;

  // Use upsert with the composite unique key for atomicity
  // (userId + complianceItemId + year = @@unique)
  try {
    const data = {
      status,
      operationStatus: operationStatus || null,
      certType: sanitizeText(certType) || null,
      operationDetail: sanitizeText(operationDetail) || null,
      relatedDocs: sanitizeText(relatedDocs) || null,
      evidenceRecords: sanitizeText(evidenceRecords) || null,
      evidence: sanitizeText(evidence) || null,
      assessment: sanitizeText(assessment) || null,
      remediation: sanitizeText(remediation) || null,
      relatedEvidence: sanitizeText(relatedEvidence) || null,
      interviewee: sanitizeText(interviewee) || null,
      managerName: sanitizeText(managerName) || null,
      reviewDate: reviewDate ? new Date(reviewDate) : null,
      score,
    };

    const gapRecord = await prisma.gapAnalysis.upsert({
      where: {
        userId_complianceItemId_year: {
          userId: user.id,
          complianceItemId,
          year: targetYear,
        },
      },
      create: {
        ...data,
        userId: user.id,
        organizationId,
        complianceItemId,
        year: targetYear,
      },
      update: data,
    });

    await logActivity({
      userId: user.id,
      type: 'GAP_UPDATE',
      action: '갭분석 업데이트',
      target: `${gapRecord.complianceItemId} (${targetYear}년)`,
    });

    return c.json({ gap: gapRecord });
  } catch (error) {
    return c.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

type GapItemInput = {
  complianceItemId: string;
  status: string;
  operationStatus?: string | null;
  certType?: string | null;
  operationDetail?: string | null;
  relatedDocs?: string | null;
  evidenceRecords?: string | null;
  evidence?: string | null;
  assessment?: string | null;
  remediation?: string | null;
  relatedEvidence?: string | null;
  interviewee?: string | null;
  managerName?: string | null;
  reviewDate?: string | null;
};

// PATCH /api/gap
gap.patch('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ upgrade: true }, 403);
  }

  const body = await c.req.json();
  const sanitizedBody = sanitizeObject(body);
  const { year, items, organizationId: rawOrgId } = sanitizedBody;

  let organizationId: string | null = null;
  if (typeof rawOrgId === 'string' && rawOrgId.trim()) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId: rawOrgId.trim() });
      if (!canWrite(ws)) {
        return c.json({ message: '조직 GAP 항목을 저장할 권한이 없습니다.' }, 403);
      }
      organizationId = ws.organizationId;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

  const targetYear = year || new Date().getFullYear();

  if (!Array.isArray(items) || items.length === 0) {
    return c.json({ message: '저장할 항목이 없습니다.' }, 400);
  }

  const finalization = await prisma.yearAssessmentFinalization.findUnique({
    where: {
      userId_year: { userId: user.id, year: targetYear },
    },
  });
  if (finalization?.status === 'approved') {
    return c.json({ message: '최종 승인된 연도는 수정할 수 없습니다. 관리자에게 문의하세요.', locked: true }, 403);
  }

  const userId = user.id;
  const operations = items.map((item: GapItemInput) => {
    const score = item.status === 'Y' ? 100 : item.status === 'P' ? 50 : 0;
    const data = {
      status: item.status,
      operationStatus: item.operationStatus || null,
      certType: sanitizeText(item.certType) || null,
      operationDetail: sanitizeText(item.operationDetail) || null,
      relatedDocs: sanitizeText(item.relatedDocs) || null,
      evidenceRecords: sanitizeText(item.evidenceRecords) || null,
      evidence: sanitizeText(item.evidence) || null,
      assessment: sanitizeText(item.assessment) || null,
      remediation: sanitizeText(item.remediation) || null,
      relatedEvidence: sanitizeText(item.relatedEvidence) || null,
      interviewee: sanitizeText(item.interviewee) || null,
      managerName: sanitizeText(item.managerName) || null,
      reviewDate: item.reviewDate ? new Date(item.reviewDate) : null,
      score,
    };

    return prisma.gapAnalysis.upsert({
      where: {
        userId_complianceItemId_year: {
          userId,
          complianceItemId: item.complianceItemId,
          year: targetYear,
        },
      },
      create: { ...data, userId, organizationId, complianceItemId: item.complianceItemId, year: targetYear },
      update: data,
    });
  });

  try {
    const results = await prisma.$transaction(operations);
    const saved = results.length;

    await logActivity({
      userId: user.id,
      type: 'GAP_UPDATE',
      action: '갭분석 일괄 업데이트',
      target: `${saved}개 항목 (${targetYear}년)`,
    });

    return c.json({ gaps: results, saved, failed: 0 });
  } catch (error) {
    return c.json({
      message: '일괄 저장 중 오류가 발생했습니다.',
      saved: 0,
      failed: items.length,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// GET /api/gap/summary
gap.get('/summary', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  const year = parseInt(c.req.query('year') || String(new Date().getFullYear()));

  const totalItems = await prisma.iSMSControl.count();
  const userGaps = await prisma.gapAnalysis.findMany({
    where: { userId: user.id, year },
  });

  const compliant = userGaps.filter((g) => g.status === 'Y').length;
  const partial = userGaps.filter((g) => g.status === 'P').length;
  const nonCompliant = userGaps.filter((g) => g.status === 'N').length;
  const na = userGaps.filter((g) => g.status === 'NA').length;
  const notAssessed = totalItems - userGaps.length;

  const validDenominator = totalItems - na > 0 ? totalItems - na : totalItems;
  const complianceRate = validDenominator > 0 ? Math.round(((compliant * 1.0 + partial * 0.5) / validDenominator) * 100) : 0;

  // 도메인별 통계
  const allItems = await prisma.iSMSControl.findMany({ orderBy: { order: 'asc' } });
  const domainMap: Record<string, { total: number; compliant: number; partial: number; nonCompliant: number; na: number; notAssessed: number }> = {};

  allItems.forEach((item) => {
    if (!domainMap[item.domain]) {
      domainMap[item.domain] = { total: 0, compliant: 0, partial: 0, nonCompliant: 0, na: 0, notAssessed: 0 };
    }
    domainMap[item.domain].total += 1;
  });

  userGaps.forEach((g) => {
    const item = allItems.find((i) => i.id === g.complianceItemId);
    if (item && domainMap[item.domain]) {
      if (g.status === 'Y') domainMap[item.domain].compliant += 1;
      else if (g.status === 'P') domainMap[item.domain].partial += 1;
      else if (g.status === 'N') domainMap[item.domain].nonCompliant += 1;
      else if (g.status === 'NA') domainMap[item.domain].na += 1;
    }
  });

  Object.values(domainMap).forEach((d) => {
    d.notAssessed = d.total - (d.compliant + d.partial + d.nonCompliant + d.na);
  });

  // 연도 목록
  const years = await prisma.gapAnalysis.findMany({
    where: { userId: user.id },
    select: { year: true },
    distinct: ['year'],
    orderBy: { year: 'desc' },
  });

  return c.json({
    year,
    total: totalItems,
    assessed: userGaps.length,
    compliant,
    partial,
    nonCompliant,
    na,
    notAssessed,
    complianceRate: Math.min(complianceRate, 100),
    domainStats: Object.entries(domainMap).map(([domain, stats]) => ({
      domain,
      ...stats,
      score: stats.total > 0
        ? Math.round(((stats.compliant + stats.partial * 0.5) / (stats.total - stats.na > 0 ? stats.total - stats.na : stats.total)) * 100)
        : 0,
    })),
    years: years.map((y) => y.year),
  });
});

// POST /api/gap/create-year
gap.post('/create-year', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  try {
    const { year } = await c.req.json();
    const targetYear = year || new Date().getFullYear();

    // Validate year is not in the past
    const currentYear = new Date().getFullYear();
    if (targetYear < currentYear - 1) {
      return c.json({
        message: '올해보다 2년 이상 과거 연도는 생성할 수 없습니다.',
      }, 400);
    }

    // Check if year already has data
    const existingCount = await prisma.gapAnalysis.count({
      where: { userId: user.id, year: targetYear },
    });

    if (existingCount > 0) {
      return c.json({
        message: `${targetYear}년도 데이터가 이미 존재합니다. (${existingCount}개 항목)`,
      }, 409);
    }

    // Get all control items
    const controls = await prisma.iSMSControl.findMany({
      select: { id: true },
    });

    if (controls.length === 0) {
      return c.json({
        message: '등록된 통제항목이 없습니다. 관리자가 통제항목을 먼저 등록해주세요.',
      }, 400);
    }

    // Bulk create empty gap analysis records for all controls
    const records = controls.map((control) => ({
      userId: user.id,
      complianceItemId: control.id,
      year: targetYear,
      status: 'NA', // Default: not applicable (unassessed)
      score: 0,
    }));

    await prisma.gapAnalysis.createMany({
      data: records,
    });

    await logActivity({
      userId: user.id,
      type: 'GAP_UPDATE',
      action: '갭분석 연도 생성',
      target: `${targetYear}년 (${records.length}개 항목)`,
    });

    return c.json({
      message: `${targetYear}년도가 생성되었습니다. (${records.length}개 통제항목)`,
      count: records.length,
      year: targetYear,
    }, 201);
  } catch (error) {
    console.error('[Gap Create Year Error]', error);
    return c.json({
      message: '연도 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// GET /api/gap/custom-control: 커스텀 통제항목 목록 조회
gap.get('/custom-control', async (c) => {
  const controls = await prisma.iSMSControl.findMany({
    where: { code: { startsWith: 'CUSTOM-' } },
    orderBy: { order: 'asc' },
  });

  return c.json({ controls });
});

// POST /api/gap/custom-control: 커스텀 통제항목 생성
gap.post('/custom-control', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '커스텀 통제항목은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  const body = await c.req.json();
  const { code, domain, area, title, description, requirement, objective, keyChecks } = body;

  if (!code || !domain || !area || !title) {
    return c.json({ message: '필수 항목이 누락되었습니다 (code, domain, area, title).' }, 400);
  }

  // CUSTOM- 접두사 확인
  const customCode = code.startsWith('CUSTOM-') ? code : `CUSTOM-${code}`;

  // 중복 코드 검사
  const existing = await prisma.iSMSControl.findUnique({ where: { code: customCode } });
  if (existing) {
    return c.json({ message: '이미 존재하는 코드입니다.' }, 409);
  }

  // 최대 order 조회
  const maxOrder = await prisma.iSMSControl.aggregate({ _max: { order: true } });
  const nextOrder = (maxOrder._max.order || 0) + 1;

  const control = await prisma.iSMSControl.create({
    data: {
      code: customCode,
      domain,
      area,
      title,
      description: description || null,
      requirement: requirement || null,
      objective: objective || null,
      keyChecks: keyChecks || null,
      order: nextOrder,
    },
  });

  return c.json({ control }, 201);
});

// DELETE /api/gap/custom-control: 커스텀 통제항목 삭제
gap.delete('/custom-control', async (c) => {
  const code = c.req.query('code');

  if (!code) {
    return c.json({ message: '코드가 필요합니다.' }, 400);
  }

  // CUSTOM- 통제항목만 삭제 허용
  if (!code.startsWith('CUSTOM-')) {
    return c.json({ message: '커스텀 통제항목만 삭제할 수 있습니다.' }, 403);
  }

  const existing = await prisma.iSMSControl.findUnique({ where: { code } });
  if (!existing) {
    return c.json({ message: '해당 통제항목을 찾을 수 없습니다.' }, 404);
  }

  await prisma.iSMSControl.delete({ where: { code } });

  return c.json({ message: '삭제되었습니다.' });
});

export default gap;

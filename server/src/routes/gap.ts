import { Hono } from 'hono';
import { logActivity } from '../lib/activity';
import { prisma } from '../lib/prisma';
import { meetsPlan } from '../lib/plan-guard';
import { requireSession } from '../middleware/auth';

const gap = new Hono();

gap.use('*', requireSession);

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

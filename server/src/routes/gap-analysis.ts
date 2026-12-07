import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { meetsPlan } from '../lib/plan-guard';
import { requireSession } from '../middleware/auth';

const gapAnalysis = new Hono();

gapAnalysis.use('*', requireSession);

// GET /api/gap-analysis/latest
gapAnalysis.get('/latest', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  try {
    const latest = await prisma.gapAnalysisResult.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!latest) {
      return c.json({
        message: '아직 갭분석 결과가 없습니다.',
        result: null,
      });
    }

    return c.json({
      result: {
        ...latest,
        categoryScores: latest.categoryScores ? JSON.parse(latest.categoryScores) : {},
        controlResults: latest.controlResults ? JSON.parse(latest.controlResults) : {},
      },
    });
  } catch (error) {
    console.error('[GapAnalysis Latest Error]', error);
    return c.json({
      message: '갭분석 결과 조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// GET /api/gap-analysis/controls
gapAnalysis.get('/controls', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  try {
    const domain = c.req.query('domain');
    const area = c.req.query('area');
    const specId = c.req.query('specId');

    // If specId is provided, return the specific ISMSSpec with its gap data
    if (specId) {
      const spec = await prisma.iSMSSpec.findUnique({
        where: { id: specId },
        select: {
          id: true,
          controlId: true,
          gapStatus: true,
          gapScore: true,
          relatedVulns: true,
          status: true,
          lastGapSync: true,
          control: { select: { title: true, domain: true, area: true, code: true } },
        },
      });

      if (!spec) {
        return c.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, 404);
      }

      const relatedVulns = spec.relatedVulns
        ? safeJsonParse(spec.relatedVulns)
        : [];

      return c.json({
        spec,
        relatedVulns,
        gapStatus: spec.gapStatus,
        gapScore: spec.gapScore,
      });
    }

    // General ISMS control listing
    const where: Record<string, string> = {};
    if (domain) where.domain = domain;
    if (area) where.area = area;

    const controls = await prisma.iSMSControl.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    return c.json({ controls, total: controls.length });
  } catch (error) {
    console.error('[Gap Analysis Controls Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

// GET /api/gap-analysis/timeline
gapAnalysis.get('/timeline', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  try {
    const diagnosticId = c.req.query('diagnosticId');
    const days = parseInt(c.req.query('days') || '30', 10);

    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - days);

    const where: Record<string, unknown> = {
      userId: user.id,
      createdAt: { gte: dateFrom },
    };
    if (diagnosticId) where.diagnosticId = diagnosticId;

    const results = await prisma.gapAnalysisResult.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        overallScore: true,
        compliantCount: true,
        partialCount: true,
        gapCount: true,
        totalControls: true,
        createdAt: true,
      },
    });

    // Group by date
    const timelineMap = new Map<string, {
      date: string;
      total: number;
      avgScore: number;
      scoreSum: number;
      compliant: number;
      nonCompliant: number;
    }>();

    for (const r of results) {
      const dateKey = r.createdAt.toISOString().split('T')[0];
      if (!timelineMap.has(dateKey)) {
        timelineMap.set(dateKey, {
          date: dateKey,
          total: 0,
          scoreSum: 0,
          avgScore: 0,
          compliant: 0,
          nonCompliant: 0,
        });
      }
      const entry = timelineMap.get(dateKey)!;
      entry.total++;
      entry.scoreSum += r.overallScore || 0;
      entry.compliant += r.compliantCount || 0;
      entry.nonCompliant += r.gapCount || 0;
    }

    const timeline = Array.from(timelineMap.values()).map(e => ({
      ...e,
      avgScore: e.total ? Math.round(e.scoreSum / e.total) : 0,
    }));

    return c.json({ timeline, total: results.length });
  } catch (error) {
    console.error('[Gap Analysis Timeline Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

function safeJsonParse(str: string): unknown[] {
  try { return JSON.parse(str); } catch { return []; }
}

export default gapAnalysis;

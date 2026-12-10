import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { notifyGapDetected } from '../lib/notifications.js';
import { requireSession } from '../middleware/auth.js';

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

const DEDUCTION_MAP: Record<string, Record<string, number>> = {
  VULNERABLE: { HIGH: 40, MEDIUM: 25, LOW: 10 },
  WARNING: { HIGH: 20, MEDIUM: 10, LOW: 5 },
  SAFE: { HIGH: 0, MEDIUM: 0, LOW: 0 },
};

// POST /api/gap-analysis/calculate
gapAnalysis.post('/calculate', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
  }

  try {
    const { diagnosticId } = await c.req.json();
    if (!diagnosticId) {
      return c.json({ message: 'diagnosticId가 필요합니다.' }, 400);
    }

    // 1. Fetch diagnostic with vulnerabilities
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id: diagnosticId, userId: user.id },
    });
    if (!diagnostic) {
      return c.json({ message: '진단을 찾을 수 없습니다.' }, 404);
    }

    // Parse vulnerabilities from the diagnostic
    let checks: Array<{ id: string; checkId?: string; title?: string; result: string; severity: string }> = [];
    try {
      if (diagnostic.vulnerabilities) {
        const parsed = JSON.parse(diagnostic.vulnerabilities);
        checks = Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // If vulnerabilities is not valid JSON, treat as empty
    }

    if (checks.length === 0) {
      return c.json({ message: '분석할 취약점 데이터가 없습니다.' }, 400);
    }

    // 2. Fetch all ISMS controls and mappings
    const controls = await prisma.iSMSControl.findMany({ orderBy: { order: 'asc' } });
    const mappings = await prisma.vulnISMSMapping.findMany();

    // Build mapping lookup: checkId -> [{ controlId, impactLevel }]
    const mappingLookup = new Map<string, Array<{ controlId: string; impactLevel: string }>>();
    for (const m of mappings) {
      if (!mappingLookup.has(m.checkId)) mappingLookup.set(m.checkId, []);
      mappingLookup.get(m.checkId)!.push({ controlId: m.controlId, impactLevel: m.impactLevel });
    }

    // 3. Calculate per-control scores
    const controlResults: Record<string, { status: string; score: number; vulns: Array<{ checkId: string; title: string; result: string; severity: string }> }> = {};

    for (const control of controls) {
      controlResults[control.code] = {
        status: 'not_applicable',
        score: 100,
        vulns: [],
      };
    }

    for (const check of checks) {
      const checkId = check.id || check.checkId;
      if (!checkId) continue;
      const mappedControls = mappingLookup.get(checkId);
      if (!mappedControls) continue;

      for (const mc of mappedControls) {
        if (!controlResults[mc.controlId]) continue;

        // 진단 데이터의 severity는 대소문자 혼용 가능 → 대문자 통일
        const result = (check.result || 'WARNING').toUpperCase();
        const severity = (check.severity || 'MEDIUM').toUpperCase();
        const deduction = DEDUCTION_MAP[result]?.[severity] ?? 10;

        controlResults[mc.controlId].vulns.push({
          checkId,
          title: check.title || '',
          result,
          severity,
        });
        controlResults[mc.controlId].score = Math.max(0, controlResults[mc.controlId].score - deduction);
      }
    }

    // Determine status for each control
    let compliantCount = 0;
    let partialCount = 0;
    let gapCount = 0;

    for (const result of Object.values(controlResults)) {
      if (result.vulns.length === 0) {
        result.status = 'not_applicable';
      } else if (result.score >= 80) {
        result.status = 'compliant';
        compliantCount++;
      } else if (result.score >= 40) {
        result.status = 'partial';
        partialCount++;
      } else {
        result.status = 'non_compliant';
        gapCount++;
      }
    }

    // 4. Calculate category scores
    const categoryScores: Record<string, { total: number; score: number }> = {};
    for (const control of controls) {
      if (!categoryScores[control.domain]) {
        categoryScores[control.domain] = { total: 0, score: 0 };
      }
      const r = controlResults[control.code];
      if (r && r.vulns.length > 0) {
        categoryScores[control.domain].total++;
        categoryScores[control.domain].score += r.score;
      }
    }

    const categoryScoreAvg: Record<string, number> = {};
    for (const [domain, data] of Object.entries(categoryScores)) {
      categoryScoreAvg[domain] = data.total > 0 ? Math.round(data.score / data.total) : 0;
    }

    const totalAssessed = compliantCount + partialCount + gapCount;
    const overallScore = totalAssessed > 0
      ? Math.round(((compliantCount * 100 + partialCount * 50) / (totalAssessed * 100)) * 100)
      : 0;

    // 5. Save result
    const result = await prisma.gapAnalysisResult.create({
      data: {
        userId: user.id,
        diagnosticId,
        totalControls: controls.length,
        compliantCount,
        partialCount,
        gapCount,
        overallScore,
        categoryScores: JSON.stringify(categoryScoreAvg),
        controlResults: JSON.stringify(controlResults),
      },
    });

    // 6. Create notifications for non_compliant items & update ISMS specs
    const nonCompliantItems = Object.entries(controlResults)
      .filter(([, r]) => r.status === 'non_compliant')
      .slice(0, 5); // Limit to top 5 to avoid notification spam

    for (const [controlCode, r] of nonCompliantItems) {
      const control = controls.find(c => c.code === controlCode);
      if (control) {
        await notifyGapDetected(user.id, controlCode, control.title, r.vulns.length);

        const existingSpec = await prisma.iSMSSpec.findFirst({
          where: { userId: user.id, controlId: controlCode },
          orderBy: { version: 'desc' },
        });
        if (existingSpec) {
          await prisma.iSMSSpec.update({
            where: { id: existingSpec.id },
            data: {
              gapStatus: 'non_compliant',
              gapScore: r.score,
              relatedVulns: JSON.stringify(r.vulns),
              lastGapSync: new Date(),
            },
          });
        }
      }
    }

    return c.json({
      result: {
        ...result,
        categoryScores: categoryScoreAvg,
        controlResults,
      },
    }, 201);
  } catch (error) {
    console.error('[GapAnalysis Calculate Error]', error);
    return c.json({
      message: '갭분석 계산 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/gap-analysis/report
gapAnalysis.post('/report', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  try {
    const { specId, diagnosticId } = await c.req.json();

    if (!specId && !diagnosticId) {
      return c.json({ message: 'specId 또는 diagnosticId가 필요합니다.' }, 400);
    }

    let controlResults: Record<string, { status: string; score: number; vulns: Array<{ checkId: string; title: string }> }> = {};
    let overallScore = 0;
    let totalControls = 0;
    let compliantCount = 0;
    let nonCompliantCount = 0;
    let partialCount = 0;
    let naCount = 0;
    let title = 'ISMS-P Gap 분석 보고서';

    if (diagnosticId) {
      // Get GapAnalysisResult by diagnosticId
      const gapResult = await prisma.gapAnalysisResult.findFirst({
        where: { diagnosticId, userId: user.id },
        orderBy: { createdAt: 'desc' },
      });

      if (gapResult) {
        try {
          controlResults = JSON.parse(gapResult.controlResults || '{}');
        } catch { controlResults = {}; }
        overallScore = gapResult.overallScore;
        totalControls = gapResult.totalControls;
        compliantCount = gapResult.compliantCount;
        partialCount = gapResult.partialCount;
        nonCompliantCount = gapResult.gapCount;
        title = '진단 기반 ISMS-P Gap 분석 보고서';
      } else {
        return c.json({ message: '갭 분석 결과가 없습니다. 먼저 갭 분석을 실행해주세요.' }, 404);
      }
    } else if (specId) {
      // Get multiple ISMSSpec gap statuses for the report
      const specs = await prisma.iSMSSpec.findMany({
        where: { userId: user.id },
        select: { controlId: true, gapStatus: true, gapScore: true, relatedVulns: true },
      });

      compliantCount = specs.filter(s => s.gapStatus === 'compliant').length;
      nonCompliantCount = specs.filter(s => s.gapStatus === 'non_compliant').length;
      partialCount = specs.filter(s => s.gapStatus === 'partial').length;
      naCount = specs.filter(s => !s.gapStatus || s.gapStatus === 'not_applicable').length;
      totalControls = specs.length;
      overallScore = totalControls
        ? Math.round((compliantCount + partialCount * 0.5) / totalControls * 100)
        : 0;

      // Build controlResults from ISMSSpec data
      for (const s of specs) {
        const vulns = s.relatedVulns
          ? safeJsonParseObjects(s.relatedVulns).map(v => ({
              checkId: (v.checkId as string) || '',
              title: (v.title as string) || '',
            }))
          : [];
        controlResults[s.controlId] = {
          status: s.gapStatus || 'not_applicable',
          score: s.gapScore || 100,
          vulns,
        };
      }

      title = 'ISMS-P Spec 기반 Gap 분석 보고서';
    }

    // Build the report
    const severityBreakdown = {
      critical: Object.values(controlResults).filter(r => r.score <= 25).length,
      high: Object.values(controlResults).filter(r => r.score > 25 && r.score <= 50).length,
      medium: Object.values(controlResults).filter(r => r.score > 50 && r.score <= 75).length,
      low: Object.values(controlResults).filter(r => r.score > 75 || r.status === 'compliant').length,
    };

    const findings = Object.entries(controlResults)
      .filter(([, r]) => r.status !== 'compliant' && r.status !== 'not_applicable')
      .map(([controlCode, r]) => ({
        controlCode,
        status: r.status,
        gapScore: r.score,
        vulnCount: r.vulns.length,
        priority: r.score <= 25 ? 'CRITICAL' : r.score <= 50 ? 'HIGH' : 'MEDIUM',
      }))
      .sort((a, b) => (a.gapScore || 0) - (b.gapScore || 0));

    const report = {
      generatedAt: new Date().toISOString(),
      generatedBy: user.name || user.email,
      title,
      overall: {
        overallScore,
        compliant: compliantCount,
        partiallyCompliant: partialCount,
        nonCompliant: nonCompliantCount,
        notApplicable: naCount,
        total: totalControls,
      },
      severityBreakdown,
      findings,
    };

    return c.json({ success: true, report });
  } catch (error) {
    console.error('[Gap Analysis Report Error]', error);
    return c.json({ message: '리포트 생성 중 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/gap-analysis/:id
gapAnalysis.get('/:id', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  const id = c.req.param('id');

  try {
    const spec = await prisma.iSMSSpec.findUnique({
      where: { id },
      include: { control: true },
    });

    if (!spec) {
      return c.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, 404);
    }
    if (spec.userId !== user.id && user.role !== 'ADMIN') {
      return c.json({ message: '접근 권한이 없습니다.' }, 403);
    }

    // Fetch latest gap analysis results for this user for context
    const latestGapResult = await prisma.gapAnalysisResult.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    // Parse controlResults to find this specific control
    let controlDetail: Record<string, unknown> = {};
    if (latestGapResult?.controlResults) {
      try {
        const allResults = JSON.parse(latestGapResult.controlResults) as Record<string, unknown>;
        controlDetail = (allResults[spec.controlId] as Record<string, unknown>) || {};
      } catch { /* ignore parse errors */ }
    }

    // Stats from ISMSSpec's own gap fields
    const stats = {
      gapScore: spec.gapScore,
      gapStatus: spec.gapStatus,
      relatedVulnCount: spec.relatedVulns ? safeJsonParse(spec.relatedVulns).length : 0,
      overallScore: latestGapResult?.overallScore ?? null,
      lastGapSync: spec.lastGapSync,
    };

    return c.json({
      spec,
      stats,
      controlDetail,
      latestGapResult: latestGapResult
        ? { id: latestGapResult.id, overallScore: latestGapResult.overallScore, createdAt: latestGapResult.createdAt }
        : null,
    });
  } catch (error) {
    console.error('[Gap Analysis Detail Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

// PATCH /api/gap-analysis/:id
gapAnalysis.patch('/:id', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  const id = c.req.param('id');
  const body = await c.req.json();

  try {
    const spec = await prisma.iSMSSpec.findUnique({ where: { id } });
    if (!spec) {
      return c.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, 404);
    }
    if (spec.userId !== user.id && user.role !== 'ADMIN') {
      return c.json({ message: '접근 권한이 없습니다.' }, 403);
    }

    const allowedFields = ['gapStatus', 'gapScore', 'status', 'improvementPlan', 'adminComment'];
    const updateData: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) updateData[key] = body[key];
    }

    if (Object.keys(updateData).length === 0) {
      return c.json({ message: '업데이트할 필드가 없습니다.' }, 400);
    }

    const updated = await prisma.iSMSSpec.update({
      where: { id },
      data: updateData as Prisma.ISMSSpecUpdateInput,
    });

    return c.json({ spec: updated, message: '업데이트되었습니다.' });
  } catch (error) {
    console.error('[Gap Analysis Update Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

function safeJsonParse(str: string): unknown[] {
  try { return JSON.parse(str); } catch { return []; }
}

function safeJsonParseObjects(str: string): Record<string, unknown>[] {
  try { const r = JSON.parse(str); return Array.isArray(r) ? r : []; } catch { return []; }
}

export default gapAnalysis;

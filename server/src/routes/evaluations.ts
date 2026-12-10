import { Hono } from 'hono';
import { generateEvaluationDraft } from '../lib/ai.js';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';

const evaluations = new Hono();

evaluations.use('*', requireSession);

// GET /api/evaluations
evaluations.get('/', async (c) => {
  const user = c.get('user');

  const id = c.req.query('id');
  const diagnosticId = c.req.query('diagnosticId');
  const checkId = c.req.query('checkId');

  try {
    // 단건 조회
    if (id) {
      const evaluation = await prisma.evaluation.findUnique({
        where: { id },
        include: {
          diagnostic: { select: { ipAddress: true, hostname: true, createdAt: true } },
          control: { select: { title: true, domain: true } },
        },
      });
      if (!evaluation) {
        return c.json({ message: '평가를 찾을 수 없습니다.' }, 404);
      }
      if (evaluation.userId !== user.id) {
        return c.json({ message: '접근 권한이 없습니다.' }, 403);
      }
      return c.json({ evaluation });
    }

    // 목록 조회 (진단별 또는 체크항목별)
    const where: { userId: string; diagnosticId?: string; checkId?: string } = { userId: user.id };
    if (diagnosticId) where.diagnosticId = diagnosticId;
    if (checkId) where.checkId = checkId;

    const list = await prisma.evaluation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        diagnostic: { select: { ipAddress: true, hostname: true } },
        control: { select: { title: true, domain: true } },
      },
    });

    return c.json({ evaluations: list });
  } catch (error) {
    return c.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/evaluations
evaluations.post('/', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
    const {
      diagnosticId, checkId, originalSeverity, adjustedSeverity,
      confidentiality, integrity, availability, situationDesc,
      complianceStatus, ismsControls, remediationPlan, ownerName,
      remediationMethod, dueDate, verificationMethod, isCompleted,
      completionDate, isVerified, evidenceConfirmed,
    } = body;

    if (!diagnosticId || !checkId) {
      return c.json({
        message: 'diagnosticId와 checkId는 필수입니다.',
      }, 400);
    }

    // 기존 평가가 있으면 업데이트(UPSERT), 없으면 생성
    const existing = await prisma.evaluation.findFirst({
      where: {
        diagnosticId,
        checkId,
        userId: user.id,
      },
    });

    const data = {
      adjustedSeverity: adjustedSeverity || null,
      confidentiality: confidentiality || null,
      integrity: integrity || null,
      availability: availability || null,
      situationDesc: situationDesc || null,
      complianceStatus: complianceStatus || null,
      ismsControls: ismsControls ? JSON.stringify(ismsControls) : null,
      remediationPlan: remediationPlan || null,
      ownerName: ownerName || null,
      remediationMethod: remediationMethod || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      verificationMethod: verificationMethod || null,
      isCompleted: isCompleted || false,
      completionDate: completionDate ? new Date(completionDate) : null,
      isVerified: isVerified || false,
      evidenceConfirmed: evidenceConfirmed || false,
    };

    let evaluation;
    if (existing) {
      evaluation = await prisma.evaluation.update({
        where: { id: existing.id },
        data,
      });
    } else {
      evaluation = await prisma.evaluation.create({
        data: {
          diagnosticId,
          userId: user.id,
          checkId,
          originalSeverity: originalSeverity || 'MEDIUM',
          ...data,
        },
      });
    }

    const status = existing ? 200 : 201;
    return c.json({ evaluation }, status);
  } catch (error) {
    return c.json({
      message: '평가 저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// DELETE /api/evaluations
evaluations.delete('/', async (c) => {
  const user = c.get('user');

  const id = c.req.query('id');
  if (!id) {
    return c.json({ message: 'ID가 필요합니다.' }, 400);
  }

  try {
    const evaluation = await prisma.evaluation.findUnique({ where: { id } });
    if (!evaluation) {
      return c.json({ message: '평가를 찾을 수 없습니다.' }, 404);
    }
    if (evaluation.userId !== user.id) {
      return c.json({ message: '접근 권한이 없습니다.' }, 403);
    }

    await prisma.evaluation.delete({ where: { id } });
    return c.json({ success: true });
  } catch (error) {
    return c.json({
      message: '삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/evaluations/ai-draft
evaluations.post('/ai-draft', async (c) => {
  try {
    const { diagnosticId, specId } = await c.req.json();

    if (!diagnosticId && !specId) {
      return c.json({ message: 'diagnosticId 또는 specId가 필요합니다.' }, 400);
    }

    let diagnosticData: Record<string, unknown> = {};
    let specData: Record<string, unknown> = {};

    if (diagnosticId) {
      const diagnostic = await prisma.diagnostic.findUnique({
        where: { id: diagnosticId },
        include: {
          asset: true,
        },
      });
      if (!diagnostic) {
        return c.json({ message: '진단을 찾을 수 없습니다.' }, 404);
      }
      diagnosticData = {
        id: diagnostic.id,
        ipAddress: diagnostic.ipAddress,
        osInfo: diagnostic.osInfo,
        hostname: diagnostic.hostname,
        vulnerabilities: JSON.parse(diagnostic.vulnerabilities || '[]'),
      };
    }

    if (specId) {
      const spec = await prisma.iSMSSpec.findUnique({
        where: { id: specId },
        include: { control: true },
      });
      if (spec) {
        const latestGapResult = await prisma.gapAnalysisResult.findFirst({
          where: { userId: spec.userId },
          orderBy: { createdAt: 'desc' },
          select: { overallScore: true, controlResults: true, createdAt: true },
        });

        specData = {
          id: spec.id,
          controlTitle: spec.control?.title,
          controlCode: spec.controlId,
          gapScore: spec.gapScore,
          gapStatus: spec.gapStatus,
          status: spec.status,
          latestGapResult,
        };
      }
    }

    // Generate AI draft content
    const draft = await generateEvaluationDraft({
      diagnostic: diagnosticData,
      spec: specData,
    });

    return c.json({
      success: true,
      draft,
      message: 'AI 평가 초안이 생성되었습니다.',
    });
  } catch (error) {
    console.error('[Evaluation AI Draft Error]', error);
    return c.json({
      message: 'AI 초안 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// GET /api/evaluations/export
evaluations.get('/export', async (c) => {
  const user = c.get('user');

  try {
    const format = c.req.query('format') || 'json';
    const diagnosticId = c.req.query('diagnosticId');

    const where: { userId: string; diagnosticId?: string } = { userId: user.id };
    if (diagnosticId) where.diagnosticId = diagnosticId;

    const list = await prisma.evaluation.findMany({
      where,
      include: {
        diagnostic: {
          select: { ipAddress: true, osInfo: true, hostname: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (format === 'csv') {
      const headers = ['id', 'checkId', '원본심각도', '조정심각도', '컴플라이언스', '평가설명', '조치계획', '담당자', '완료여부', '검증여부', '진단IP', 'OS', '평가일시'];
      const rows = list.map(e => [
        e.id,
        e.checkId,
        e.originalSeverity,
        e.adjustedSeverity || '',
        e.complianceStatus || '',
        e.situationDesc || '',
        e.remediationPlan || '',
        e.ownerName || '',
        e.isCompleted ? 'Y' : 'N',
        e.isVerified ? 'Y' : 'N',
        e.diagnostic?.ipAddress || '',
        (() => { try { const o = JSON.parse(e.diagnostic?.osInfo || '{}'); return o.osName || o.osType || e.diagnostic?.osInfo || ''; } catch { return e.diagnostic?.osInfo || ''; } })(),
        e.createdAt.toISOString(),
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(r => r.map(v => `"${v.replace(/"/g, '""')}"`).join(',')),
      ].join('\n');

      return c.body(csvContent, 200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="evaluations_export_${Date.now()}.csv"`,
      });
    }

    const exportData = list.map(e => ({
      id: e.id,
      checkId: e.checkId,
      originalSeverity: e.originalSeverity,
      adjustedSeverity: e.adjustedSeverity,
      complianceStatus: e.complianceStatus,
      situationDesc: e.situationDesc,
      remediationPlan: e.remediationPlan,
      ownerName: e.ownerName,
      isCompleted: e.isCompleted,
      isVerified: e.isVerified,
      ismsControls: e.ismsControls,
      diagnosticIp: e.diagnostic?.ipAddress,
      diagnosticOs: (() => { try { const o = JSON.parse(e.diagnostic?.osInfo || '{}'); return o.osName || o.osType || e.diagnostic?.osInfo; } catch { return e.diagnostic?.osInfo; } })(),
      diagnosticDate: e.diagnostic?.createdAt,
      evaluatedAt: e.createdAt,
      updatedAt: e.updatedAt,
    }));

    return c.json({ evaluations: exportData, total: exportData.length });
  } catch (error) {
    console.error('[Evaluation Export Error]', error);
    return c.json({ message: '내보내기 중 오류가 발생했습니다.' }, 500);
  }
});

export default evaluations;

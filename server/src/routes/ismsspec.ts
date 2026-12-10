import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { createNotification, notifySpecSubmitted } from '../lib/notifications.js';
import { generateISMSDraft } from '../lib/ai.js';
import { requireSession } from '../middleware/auth.js';

const ismsspec = new Hono();

ismsspec.use('*', requireSession);

// GET /api/ismsspec
ismsspec.get('/', async (c) => {
  const user = c.get('user');

  const controlId = c.req.query('controlId');
  const id = c.req.query('id');

  try {
    if (id) {
      const spec = await prisma.iSMSSpec.findUnique({
        where: { id },
        include: { control: { select: { code: true, title: true, domain: true, area: true, objective: true } } },
      });
      if (!spec) return c.json({ message: '명세서를 찾을 수 없습니다.' }, 404);
      if (spec.userId !== user.id) return c.json({ message: '접근 권한이 없습니다.' }, 403);
      return c.json({ spec });
    }

    if (controlId) {
      // 특정 통제항목의 최신 버전 명세서
      const spec = await prisma.iSMSSpec.findFirst({
        where: { userId: user.id, controlId },
        orderBy: { version: 'desc' },
        include: { control: { select: { code: true, title: true, domain: true, area: true, objective: true, requirement: true } } },
      });
      return c.json({ spec });
    }

    // 전체 목록 (최신 버전만)
    const specs = await prisma.iSMSSpec.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      include: { control: { select: { code: true, title: true, domain: true, area: true } } },
      // prisma does not support distinct on a relation field directly, so we group client-side
    });

    // Deduplicate by controlId, keeping only the latest version
    const latestByControl = new Map<string, typeof specs[0]>();
    for (const spec of specs) {
      const existing = latestByControl.get(spec.controlId);
      if (!existing || spec.version > existing.version) {
        latestByControl.set(spec.controlId, spec);
      }
    }

    return c.json({ specs: Array.from(latestByControl.values()) });
  } catch (error) {
    return c.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/ismsspec/submit
ismsspec.post('/submit', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
    const { controlId } = body;

    if (!controlId) {
      return c.json({ message: '통제항목 코드(controlId)는 필수입니다.' }, 400);
    }

    // Get the latest version of this spec
    const latestSpec = await prisma.iSMSSpec.findFirst({
      where: { userId: user.id, controlId },
      orderBy: { version: 'desc' },
      include: { control: { select: { title: true } } },
    });

    if (!latestSpec) {
      return c.json({ message: '제출할 명세서가 없습니다. 먼저 저장해주세요.' }, 400);
    }

    if (latestSpec.status !== 'draft') {
      return c.json({ message: `현재 상태(${latestSpec.status})에서는 검토 요청할 수 없습니다.` }, 400);
    }

    // Update status to submitted
    const updated = await prisma.iSMSSpec.update({
      where: { id: latestSpec.id },
      data: { status: 'submitted' },
    });

    // Notify user
    await notifySpecSubmitted(user.id, controlId, latestSpec.control.title);

    // Notify all admins
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: 'spec_submitted',
        title: '📋 운영명세서 검토 요청',
        message: `${user.email || '사용자'}님이 ${latestSpec.control.title} 항목의 검토를 요청했습니다.`,
        link: `/admin/isms-specs?controlId=${controlId}`,
      });
    }

    return c.json({ spec: updated });
  } catch (error) {
    return c.json({
      message: '검토 요청 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/ismsspec/ai-draft
ismsspec.post('/ai-draft', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
    const { controlCode } = body;

    if (!controlCode) {
      return c.json({ message: '통제항목 코드(controlCode)는 필수입니다.' }, 400);
    }

    // Fetch ISMS control info
    const control = await prisma.iSMSControl.findUnique({
      where: { code: controlCode },
    });

    if (!control) {
      return c.json({ message: '존재하지 않는 통제항목입니다.' }, 404);
    }

    // Fetch related vulnerabilities from latest diagnostics
    const mappings = await prisma.vulnISMSMapping.findMany({
      where: { controlId: controlCode },
    });

    const relatedCheckIds = Array.from(new Set(mappings.map(m => m.checkId)));

    // Fetch latest evaluations for these check IDs to get vulnerability data
    const latestDiagnostic = await prisma.diagnostic.findFirst({
      where: { userId: user.id, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      include: {
        evaluations: {
          where: relatedCheckIds.length > 0 ? { checkId: { in: relatedCheckIds } } : undefined,
        },
      },
    });

    const relatedVulns = (latestDiagnostic?.evaluations || []).map(ev => ({
      checkId: ev.checkId,
      title: ev.checkId,
      result: ev.complianceStatus || 'not_assessed',
      severity: ev.adjustedSeverity || ev.originalSeverity,
    }));

    // Generate draft via AI
    const draft = await generateISMSDraft({
      controlCode: control.code,
      controlTitle: control.title,
      controlObjective: control.objective || '',
      controlRequirement: control.requirement || '',
      relatedVulns,
    });

    return c.json({ draft });
  } catch (error) {
    return c.json({
      message: '초안 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/ismsspec
ismsspec.post('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
  }

  try {
    const body = await c.req.json();
    const {
      controlId, status, complianceStatus, situationDesc, evidenceDesc,
      ownerDept, ownerName, relatedDocs, reviewCycle, lastReviewDate, nextReviewDate,
      improvementPlan, improvementDueDate, evidenceFiles,
      gapStatus, gapScore, relatedVulns, adminComment,
    } = body;

    if (!controlId) {
      return c.json({ message: '통제항목 코드(controlId)는 필수입니다.' }, 400);
    }

    // Check if control exists
    const control = await prisma.iSMSControl.findUnique({ where: { code: controlId } });
    if (!control) {
      return c.json({ message: '존재하지 않는 통제항목입니다.' }, 404);
    }

    // Get current version and increment
    const existingSpec = await prisma.iSMSSpec.findFirst({
      where: { userId: user.id, controlId },
      orderBy: { version: 'desc' },
    });
    const newVersion = existingSpec ? existingSpec.version + 1 : 1;

    const spec = await prisma.iSMSSpec.create({
      data: {
        userId: user.id,
        controlId,
        version: newVersion,
        status: status || 'draft',
        complianceStatus: complianceStatus || 'not_applicable',
        situationDesc: situationDesc || null,
        evidenceDesc: evidenceDesc || null,
        ownerDept: ownerDept || null,
        ownerName: ownerName || null,
        relatedDocs: relatedDocs || null,
        reviewCycle: reviewCycle || null,
        lastReviewDate: lastReviewDate ? new Date(lastReviewDate) : null,
        nextReviewDate: nextReviewDate ? new Date(nextReviewDate) : null,
        improvementPlan: improvementPlan || null,
        improvementDueDate: improvementDueDate ? new Date(improvementDueDate) : null,
        evidenceFiles: evidenceFiles || null,
        gapStatus: gapStatus || null,
        gapScore: gapScore ?? null,
        relatedVulns: relatedVulns || null,
        adminComment: adminComment || null,
      },
    });

    return c.json({ spec }, 201);
  } catch (error) {
    return c.json({
      message: '명세서 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// PATCH /api/ismsspec
ismsspec.patch('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
  }

  try {
    const body = await c.req.json();
    const { id, ...updateFields } = body;

    if (!id) {
      return c.json({ message: 'ID가 필요합니다.' }, 400);
    }

    const existing = await prisma.iSMSSpec.findUnique({ where: { id } });
    if (!existing) return c.json({ message: '명세서를 찾을 수 없습니다.' }, 404);
    if (existing.userId !== user.id) return c.json({ message: '접근 권한이 없습니다.' }, 403);

    const data: Record<string, unknown> = {};
    const stringFields = ['status', 'complianceStatus', 'situationDesc', 'evidenceDesc', 'ownerDept', 'ownerName', 'relatedDocs', 'reviewCycle', 'improvementPlan', 'evidenceFiles', 'gapStatus', 'relatedVulns', 'adminComment'];
    const numberFields = ['gapScore'];
    const dateFields = ['lastReviewDate', 'nextReviewDate', 'improvementDueDate'];

    for (const field of stringFields) {
      if (field in updateFields) data[field] = updateFields[field];
    }
    for (const field of numberFields) {
      if (field in updateFields) data[field] = updateFields[field];
    }
    for (const field of dateFields) {
      if (updateFields[field]) data[field] = new Date(updateFields[field]);
    }

    const spec = await prisma.iSMSSpec.update({ where: { id }, data });
    return c.json({ spec });
  } catch (error) {
    return c.json({
      message: '수정 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// DELETE /api/ismsspec?id=...
ismsspec.delete('/', async (c) => {
  const user = c.get('user');

  const id = c.req.query('id');
  if (!id) return c.json({ message: 'ID가 필요합니다.' }, 400);

  try {
    const spec = await prisma.iSMSSpec.findUnique({ where: { id } });
    if (!spec) return c.json({ message: '명세서를 찾을 수 없습니다.' }, 404);
    if (spec.userId !== user.id) return c.json({ message: '접근 권한이 없습니다.' }, 403);

    await prisma.iSMSSpec.delete({ where: { id } });
    return c.json({ success: true });
  } catch (error) {
    return c.json({
      message: '삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

export default ismsspec;

import { Hono, type Context } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { notifySpecApproved, notifySpecRejected } from '../lib/notifications.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

const adminIsmsSpecs = new Hono();

adminIsmsSpecs.use('*', requireSession);

function requireAdmin(c: Context): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

// GET /api/admin/isms-specs
adminIsmsSpecs.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const manuals = await prisma.operationManual.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, company: true } },
        approver: { select: { id: true, name: true, email: true } },
      },
    });

    return c.json({ manuals });
  } catch (error) {
    console.error('[Admin ISMS Specs Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

// PATCH /api/admin/isms-specs
adminIsmsSpecs.patch('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const { id, status, adminComment } = await c.req.json();

    if (!id || !status) {
      return c.json({ message: 'ID와 상태값이 필요합니다.' }, 400);
    }

    if (!['published', 'draft'].includes(status)) {
      return c.json({ message: '유효하지 않은 상태값입니다.' }, 400);
    }

    const manual = await prisma.operationManual.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!manual) {
      return c.json({ message: '운영명세서를 찾을 수 없습니다.' }, 404);
    }

    // Update the manual status (with approval/signature info)
    const updateData: Prisma.OperationManualUncheckedUpdateInput = {
      status,
    };
    if (status === 'published') {
      updateData.approvedBy = guard.name || guard.email || '관리자';
      updateData.approvedById = guard.id;
      updateData.approvedAt = new Date();
      updateData.signature = `${guard.name || guard.email || '관리자'} (서명)`;
    } else if (status === 'draft') {
      updateData.rejectReason = adminComment || '검토 결과 반려';
    }

    const updated = await prisma.operationManual.update({
      where: { id },
      data: updateData,
    });

    // Send notification
    const controlName = manual.title;
    if (status === 'published') {
      await notifySpecApproved(manual.userId, id, controlName);
    } else {
      await notifySpecRejected(manual.userId, id, controlName, adminComment || '검토 결과 반려');
    }

    // Create activity log
    await prisma.activityLog.create({
      data: {
        userId: guard.id,
        type: 'ADMIN_ACTION',
        action: status === 'published' ? '운영명세서 승인' : '운영명세서 반려',
        target: `manual:${id}`,
      },
    });

    return c.json({ manual: updated });
  } catch (error) {
    console.error('[Admin ISMS Review Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

interface ApproveRequestBody {
  id: string;
  approvalComment?: string;
  nextReviewDate?: string;
}

// POST /api/admin/isms-specs/approve
adminIsmsSpecs.post('/approve', async (c) => {
  const user = c.get('user');

  // Check if user is security officer (not just admin)
  if (!user?.id || !user.isSecurityOfficer) {
    return c.json(
      { message: '보안 오퍼서 권한이 필요합니다.', error: 'UNAUTHORIZED' },
      403
    );
  }

  try {
    const body: ApproveRequestBody = await c.req.json();

    if (!body.id) {
      return c.json({ message: 'ISMSSpec ID 가 필요합니다.' }, 400);
    }

    // Validate nextReviewDate format if provided
    let parsedNextReviewDate: Date | undefined;
    if (body.nextReviewDate) {
      const date = new Date(body.nextReviewDate);
      if (isNaN(date.getTime())) {
        return c.json(
          { message: '다음 검토 날짜는 유효한 날짜 형식이어야 합니다.' },
          400
        );
      }
      parsedNextReviewDate = date;
    }

    // Find the ISMSSpec record
    const spec = await prisma.iSMSSpec.findUnique({
      where: { id: body.id },
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    if (!spec) {
      return c.json(
        { message: 'ISMSSpec 을 (를) 찾을 수 없습니다.', error: 'NOT_FOUND' },
        404
      );
    }

    // Build update data
    const updateData: Prisma.ISMSSpecUpdateInput = {};

    // Update review cycle dates
    if (parsedNextReviewDate) {
      updateData.lastReviewDate = new Date();
      updateData.nextReviewDate = parsedNextReviewDate;

      // Calculate review cycle duration in days for display
      const msPerDay = 24 * 60 * 60 * 1000;
      const cycleDays = Math.floor(
        (parsedNextReviewDate.getTime() - new Date().getTime()) / msPerDay
      );
      updateData.reviewCycle = `${cycleDays}일`;
    }

    // Add approval metadata if comment provided
    if (body.approvalComment) {
      updateData.adminComment = body.approvalComment;
    }

    // Update the ISMSSpec record
    const updatedSpec = await prisma.iSMSSpec.update({
      where: { id: body.id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    // Record approval in audit trail (ActivityLog)
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        type: 'ADMIN_ACTION',
        action: `ISMSSpec 승인 (${body.id})`,
        target: `ismsspec:${body.id}`,
      },
    });

    return c.json({
      success: true,
      spec: updatedSpec,
    });
  } catch (error) {
    console.error('[ISMS Approve Error]', error);

    // Generic server error
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/admin/isms-specs/review
adminIsmsSpecs.post('/review', async (c) => {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }

  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자만 검토를 수행할 수 있습니다.' }, 403);
  }

  try {
    const body = await c.req.json();
    const { specId, result, comment } = body;

    if (!specId || !result) {
      return c.json({ message: 'specId와 result는 필수입니다.' }, 400);
    }

    if (!['approved', 'conditional', 'rejected'].includes(result)) {
      return c.json({ message: 'result는 approved/conditional/rejected 중 하나여야 합니다.' }, 400);
    }

    const spec = await prisma.iSMSSpec.findUnique({
      where: { id: specId },
      include: { control: { select: { title: true, domain: true, area: true } }, user: { select: { id: true } } },
    });

    if (!spec) {
      return c.json({ message: '명세서를 찾을 수 없습니다.' }, 404);
    }

    if (spec.status !== 'submitted' && spec.status !== 'reviewing') {
      return c.json({ message: `현재 상태(${spec.status})에서는 검토할 수 없습니다.` }, 400);
    }

    const newStatus = result === 'approved' ? 'approved' : result === 'conditional' ? 'approved' : 'rejected';
    const newComplianceStatus = result === 'approved' ? 'compliant' : result === 'conditional' ? 'partial' : 'non_compliant';

    const updated = await prisma.iSMSSpec.update({
      where: { id: specId },
      data: {
        status: newStatus,
        complianceStatus: newComplianceStatus,
        adminComment: comment || null,
        reviewerId: user.id,
        reviewedAt: new Date(),
      },
    });

    // Notify the spec owner
    if (result === 'approved') {
      await notifySpecApproved(spec.user.id, spec.controlId, spec.control.title);
    } else {
      await notifySpecRejected(spec.user.id, spec.controlId, spec.control.title, comment || '사유가 명시되지 않음');
    }

    // If approved, also update the corresponding OperationManual if it exists
    if (result === 'approved') {
      await prisma.operationManual.updateMany({
        where: {
          userId: spec.user.id,
          domain: spec.control.domain,
          area: spec.control.area,
          status: 'submitted',
        },
        data: {
          status: 'approved',
          approvedBy: user.name || user.email || 'Admin',
          approvedById: user.id,
          approvedAt: new Date(),
        },
      });
    }

    return c.json({ spec: updated });
  } catch (error) {
    return c.json({
      message: '검토 처리 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// GET /api/admin/isms-specs/:id
adminIsmsSpecs.get('/:id', async (c) => {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }

  // Only admin can access this endpoint
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자만 접근 가능합니다.' }, 403);
  }

  const id = c.req.param('id');

  try {
    const spec = await prisma.iSMSSpec.findUnique({
      where: { id },
      include: {
        control: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!spec) {
      return c.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, 404);
    }

    // Fetch latest GapAnalysisResult for the spec's user for context
    const latestGapResult = await prisma.gapAnalysisResult.findFirst({
      where: { userId: spec.userId },
      orderBy: { createdAt: 'desc' },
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

    // Parse relatedVulns
    const relatedVulns = spec.relatedVulns
      ? safeJsonParse(spec.relatedVulns)
      : [];

    return c.json({
      spec: {
        ...spec,
        relatedVulns,
        gapResults: latestGapResult ? [latestGapResult] : [],
      },
      metadata: {
        gapStatus: spec.gapStatus,
        gapScore: spec.gapScore,
        relatedVulnCount: relatedVulns.length,
        lastGapSync: spec.lastGapSync,
        overallSummary: latestGapResult
          ? {
              overallScore: latestGapResult.overallScore,
              compliant: latestGapResult.compliantCount,
              nonCompliant: latestGapResult.gapCount,
              partial: latestGapResult.partialCount,
              total: latestGapResult.totalControls,
            }
          : null,
      },
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('[Admin ISMS Spec Detail Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

function safeJsonParse(str: string): unknown[] {
  try { return JSON.parse(str); } catch { return []; }
}

export default adminIsmsSpecs;

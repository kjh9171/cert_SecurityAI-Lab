import { Hono, type Context } from 'hono';
import { logActivity } from '../lib/activity.js';
import {
  notifySpecApproved,
  notifySpecRejected,
  notifySpecSubmitted,
} from '../lib/notifications.js';
import { meetsPlan, normalizePlan } from '../lib/plan-guard.js';
import { prisma } from '../lib/prisma.js';
import type { SessionUser } from '../lib/session.js';
import { resolveWorkspace, WorkspaceError } from '../lib/tenancy.js';
import { requireSession } from '../middleware/auth.js';

const manual = new Hono();

manual.use('*', requireSession);

/**
 * requirePlan('PRO') 인라인 포팅 — server plan-guard 에는 requirePlan 이 없음.
 * 403 응답 본문은 src/lib/plan-guard.ts 의 requirePlan 과 동일하게 유지한다.
 */
function requirePro(c: Context, user: SessionUser) {
  const plan = normalizePlan(user.plan);
  if (meetsPlan(plan, 'PRO')) return null;
  return c.json(
    {
      message: 'Pro 플랜에서만 이용 가능한 기능입니다.',
      code: 'PLAN_REQUIRED',
      requiredPlan: 'PRO',
      currentPlan: plan,
      upgrade: true,
    },
    403
  );
}

// GET /api/manual
manual.get('/', async (c) => {
  const user = c.get('user');

  const denied = requirePro(c, user);
  if (denied) return denied;

  // 조직 공유 수동 문서 — organizationId 지정 시 멤버십 검증 후 조직 문서만
  const organizationId = c.req.query('organizationId') ?? undefined;
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(user.id, { organizationId });
      const manuals = await prisma.operationManual.findMany({
        where: ws.organizationId
          ? { organizationId: ws.organizationId }
          : { userId: user.id, organizationId: null },
        orderBy: { updatedAt: 'desc' },
        include: { approver: { select: { name: true, email: true } } },
      });
      return c.json({ manuals, workspace: { organizationId: ws.organizationId, role: ws.role } });
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return c.json({ message: error.message }, 403);
      }
      throw error;
    }
  }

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

  let userIdFilter: { userId: string } | { userId: { in: string[] } } | undefined = { userId: user.id };

  if (userRole === 'ADMIN') {
    userIdFilter = undefined;
  } else if (userRole === 'MANAGER' && userCompany) {
    const companyUsers = await prisma.user.findMany({
      where: { company: userCompany },
      select: { id: true },
    });
    userIdFilter = { userId: { in: companyUsers.map((u) => u.id) } };
  }

  const manuals = await prisma.operationManual.findMany({
    where: userIdFilter,
    orderBy: { updatedAt: 'desc' },
    include: {
      approver: { select: { name: true, email: true } },
    },
  });

  return c.json({ manuals });
});

// POST /api/manual
manual.post('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
  }

  const { id, title, content, version, status } = await c.req.json();

  if (!title || !content) {
    return c.json({ message: '제목과 내용을 입력해주세요.' }, 400);
  }

  try {
    let manualRecord;
    if (id) {
      manualRecord = await prisma.operationManual.update({
        where: { id, userId: user.id },
        data: { title, content, version: version || '1.0', status: status || 'draft' },
      });
    } else {
      manualRecord = await prisma.operationManual.create({
        data: {
          userId: user.id,
          title,
          content,
          version: version || '1.0',
          status: status || 'draft',
        },
      });
    }

    await prisma.manualVersion.create({
      data: {
        manualId: manualRecord.id,
        userId: user.id,
        title: manualRecord.title,
        content: manualRecord.content,
        version: manualRecord.version,
        status: manualRecord.status,
        domain: manualRecord.domain,
        area: manualRecord.area,
        changeLog: content !== manualRecord.content ? `Version ${manualRecord.version} saved` : null,
      },
    });

    return c.json({ manual: manualRecord });
  } catch (error) {
    return c.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// PATCH /api/manual
manual.patch('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
  }

  const { id, status, title, content, domain, area, approvedBy, approvedAt, signature } = await c.req.json();

  if (!id) {
    return c.json({ message: 'ID가 필요합니다.' }, 400);
  }

  try {
    const data: {
      status?: string;
      title?: string;
      content?: string;
      domain?: string;
      area?: string;
      approvedBy?: string;
      approvedAt?: Date;
      signature?: string;
      rejectReason?: string | null;
    } = {};
    if (status) data.status = status;
    if (title) data.title = title;
    if (content) data.content = content;
    if (domain) data.domain = domain;
    if (area) data.area = area;

    if (status === 'published') {
      if (approvedBy) data.approvedBy = approvedBy;
      if (approvedAt) data.approvedAt = new Date(approvedAt);
      if (signature) data.signature = signature;
    }

    // If returning to draft from rejected, clear rejection data
    if (status === 'draft') {
      data.rejectReason = null;
    }

    const updated = await prisma.operationManual.update({
      where: { id, userId: user.id },
      data,
    });

    // If submitted, create notification
    if (status === 'submitted') {
      try {
        await notifySpecSubmitted(user.id, id, updated.title);
      } catch { /* notification is best-effort */ }
    }

    return c.json({ manual: updated });
  } catch (error) {
    return c.json({
      message: '수정 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// DELETE /api/manual?id=X
manual.delete('/', async (c) => {
  const user = c.get('user');

  const denied = requirePro(c, user);
  if (denied) return denied;

  const id = c.req.query('id');

  if (!id) {
    return c.json({ message: 'ID가 필요합니다.' }, 400);
  }

  try {
    await prisma.operationManual.delete({
      where: { id, userId: user.id },
    });

    return c.json({ success: true });
  } catch {
    return c.json({ message: '삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// ============================================================
// /api/manual/finalize — 연도별 통제항목 평가 최종결제 API
// ============================================================

// GET /api/manual/finalize
manual.get('/finalize', async (c) => {
  const user = c.get('user');

  const denied = requirePro(c, user);
  if (denied) return denied;

  const year = parseInt(c.req.query('year') || String(new Date().getFullYear()));

  try {
    const finalization = await prisma.yearAssessmentFinalization.findUnique({
      where: {
        userId_year: {
          userId: user.id,
          year,
        },
      },
      include: {
        approvals: {
          orderBy: { approvedAt: 'desc' },
        },
      },
    });

    const totalItems = await prisma.iSMSControl.count();
    const userGaps = await prisma.gapAnalysis.findMany({
      where: { userId: user.id, year },
    });
    const assessed = userGaps.length;
    const compliant = userGaps.filter((g) => g.status === 'Y').length;
    const partial = userGaps.filter((g) => g.status === 'P').length;
    const nonCompliant = userGaps.filter((g) => g.status === 'N').length;
    const notAssessed = totalItems - assessed;
    const validDenominator = totalItems - userGaps.filter((g) => g.status === 'NA').length;
    const complianceRate = validDenominator > 0
      ? Math.round(((compliant * 1.0 + partial * 0.5) / validDenominator) * 100)
      : 0;

    return c.json({
      finalization,
      stats: {
        total: totalItems,
        assessed,
        compliant,
        partial,
        nonCompliant,
        notAssessed,
        complianceRate: Math.min(complianceRate, 100),
      },
    });
  } catch (error) {
    return c.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/manual/finalize
manual.post('/finalize', async (c) => {
  const user = c.get('user');

  const denied = requirePro(c, user);
  if (denied) return denied;

  const body = await c.req.json();
  const { year, status, approvedBy, approverComment, addApproval } = body;

  if (!year || !status) {
    return c.json({ message: '연도와 상태는 필수입니다.' }, 400);
  }

  if (!['in_progress', 'completed', 'approved'].includes(status)) {
    return c.json({ message: '유효하지 않은 상태값입니다.' }, 400);
  }

  try {
    const existing = await prisma.yearAssessmentFinalization.findUnique({
      where: {
        userId_year: {
          userId: user.id,
          year,
        },
      },
    });

    const data: {
      status: string;
      approvedBy?: string | null;
      approvedAt?: Date;
      approverComment?: string;
    } = { status };
    if (status === 'approved') {
      data.approvedBy = approvedBy || user.name || user.email;
      data.approvedAt = new Date();
      if (approverComment) data.approverComment = approverComment;
    }

    let finalization;
    if (existing) {
      finalization = await prisma.yearAssessmentFinalization.update({
        where: { id: existing.id },
        data,
        include: { approvals: true },
      });
    } else {
      finalization = await prisma.yearAssessmentFinalization.create({
        data: {
          userId: user.id,
          year,
          status,
          approvedBy: status === 'approved' ? (approvedBy || user.name || user.email) : null,
          approvedAt: status === 'approved' ? new Date() : null,
          approverComment: status === 'approved' ? (approverComment || null) : null,
        },
        include: { approvals: true },
      });
    }

    if (addApproval && addApproval.approverName) {
      await prisma.finalizationApproval.create({
        data: {
          finalizationId: finalization.id,
          userId: user.id,
          approverName: addApproval.approverName,
          approverComment: addApproval.approverComment || null,
        },
      });

      finalization = await prisma.yearAssessmentFinalization.findUnique({
        where: { id: finalization.id },
        include: {
          approvals: {
            orderBy: { approvedAt: 'desc' },
          },
        },
      });
    }

    await logActivity({
      userId: user.id,
      type: 'MANUAL_UPDATE',
      action: status === 'approved' ? '통제항목 평가 최종결제' : '통제항목 평가 상태 변경',
      target: `${year}년`,
    });

    return c.json({ finalization });
  } catch (error) {
    return c.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// PATCH /api/manual/finalize — 최종 승인 되돌리기 (관리자 전용)
manual.patch('/finalize', async (c) => {
  const user = c.get('user');

  const denied = requirePro(c, user);
  if (denied) return denied;
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자만 되돌리기를 실행할 수 있습니다.' }, 403);
  }

  const body = await c.req.json();
  const { year } = body;
  if (!year) {
    return c.json({ message: '연도가 필요합니다.' }, 400);
  }

  try {
    const existing = await prisma.yearAssessmentFinalization.findUnique({
      where: { userId_year: { userId: user.id, year } },
      select: { id: true, status: true },
    });

    if (!existing || existing.status !== 'approved') {
      return c.json({ message: '승인된 상태가 아닙니다.' }, 400);
    }

    const finalization = await prisma.yearAssessmentFinalization.update({
      where: { id: existing.id },
      data: {
        status: 'in_progress',
        approvedBy: null,
        approvedAt: null,
        approverComment: null,
        revertedBy: user.name || user.email,
        revertedAt: new Date(),
      },
      include: { approvals: { orderBy: { approvedAt: 'desc' } } },
    });

    await logActivity({
      userId: user.id,
      type: 'MANUAL_UPDATE',
      action: '통제항목 평가 최종결제 되돌리기',
      target: `${year}년`,
    });

    return c.json({ finalization });
  } catch (error) {
    return c.json({
      message: '되돌리기 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// ============================================================
// /api/manual/review — 정보보호책임자 운영명세서 검토 API
// isSecurityOfficer 플래그가 true인 사용자가
// 같은 회사의 운영명세서를 검토(승인/반려)할 수 있다.
// ============================================================

// GET /api/manual/review
manual.get('/review', async (c) => {
  try {
    const user = c.get('user');

    const denied = requirePro(c, user);
    if (denied) return denied;

    const reviewer = await prisma.user.findUnique({
      where: { id: user.id },
      select: { isSecurityOfficer: true, company: true },
    });

    if (!reviewer?.isSecurityOfficer) {
      return c.json({ message: '검토 권한이 없습니다.' }, 403);
    }

    const manualId = c.req.query('manualId');

    // 단건 조회: manualId가 주어지면 해당 명세서 반환 (모든 상태)
    if (manualId) {
      const manualRecord = await prisma.operationManual.findUnique({
        where: { id: manualId },
        include: {
          user: { select: { id: true, name: true, email: true, company: true } },
          approver: { select: { id: true, name: true, email: true } },
        },
      });

      if (!manualRecord) {
        return c.json({ message: '운영명세서를 찾을 수 없습니다.' }, 404);
      }

      // 같은 회사 사용자의 명세서만 조회 가능
      if (reviewer.company && manualRecord.user.company !== reviewer.company) {
        return c.json({ message: '조회 권한이 없습니다.' }, 403);
      }

      return c.json({ manual: manualRecord });
    }

    // 목록 조회: 같은 회사의 submitted 상태 명세서 (본인 제외)
    const manuals = await prisma.operationManual.findMany({
      where: {
        status: 'submitted',
        userId: { not: user.id },
        ...(reviewer.company
          ? { user: { company: reviewer.company } }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, company: true } },
        approver: { select: { id: true, name: true, email: true } },
      },
    });

    return c.json({ manuals });
  } catch (error) {
    console.error('[Review GET Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

// PATCH /api/manual/review
manual.patch('/review', async (c) => {
  try {
    const user = c.get('user');

    const denied = requirePro(c, user);
    if (denied) return denied;

    const reviewer = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (!reviewer?.isSecurityOfficer) {
      return c.json({ message: '검토 권한이 없습니다.' }, 403);
    }

    const { id, status, adminComment } = await c.req.json();

    if (!id || !status) {
      return c.json({ message: 'ID와 상태값이 필요합니다.' }, 400);
    }

    if (!['published', 'draft'].includes(status)) {
      return c.json({ message: '유효하지 않은 상태값입니다.' }, 400);
    }

    const manualRecord = await prisma.operationManual.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!manualRecord) {
      return c.json({ message: '운영명세서를 찾을 수 없습니다.' }, 404);
    }

    if (manualRecord.status !== 'submitted') {
      return c.json({ message: `현재 상태(${manualRecord.status})에서는 검토할 수 없습니다.` }, 400);
    }

    const updateData: {
      status: string;
      approvedBy?: string | null;
      approvedById?: string;
      approvedAt?: Date;
      signature?: string;
      rejectReason?: string;
    } = {
      status,
    };
    if (status === 'published') {
      updateData.approvedBy = user.name || user.email;
      updateData.approvedById = user.id;
      updateData.approvedAt = new Date();
      updateData.signature = `${user.name || user.email} (서명)`;
    } else if (status === 'draft') {
      updateData.rejectReason = adminComment || '검토 결과 반려';
    }

    const updated = await prisma.operationManual.update({
      where: { id },
      data: updateData,
    });

    // 알림 전송
    const controlName = manualRecord.title;
    if (status === 'published') {
      await notifySpecApproved(manualRecord.userId, id, controlName);
    } else {
      await notifySpecRejected(manualRecord.userId, id, controlName, adminComment || '검토 결과 반려');
    }

    return c.json({ manual: updated });
  } catch (error) {
    console.error('[Review PATCH Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

// GET /api/manual/versions?manualId=X
manual.get('/versions', async (c) => {
  const user = c.get('user');

  const denied = requirePro(c, user);
  if (denied) return denied;

  const manualId = c.req.query('manualId');

  if (!manualId) {
    return c.json({ message: 'manualId가 필요합니다.' }, 400);
  }

  try {
    // 소유자 본인 또는 리뷰어 권한(동일 company/ADMIN/정보보호책임자)이면 조회 가능
    const manualRecord = await prisma.operationManual.findUnique({
      where: { id: manualId },
      include: { user: { select: { company: true } } },
    });
    if (!manualRecord) {
      return c.json({ message: '운영명세서를 찾을 수 없습니다.' }, 404);
    }

    const reviewer = await prisma.user.findUnique({
      where: { id: user.id },
      select: { isSecurityOfficer: true, company: true, role: true },
    });
    const isOwner = manualRecord.userId === user.id;
    const isAdmin = reviewer?.role === 'ADMIN';
    const isReviewer =
      (reviewer?.isSecurityOfficer ?? false) &&
      (!reviewer?.company || manualRecord.user.company === reviewer.company);

    if (!isOwner && !isAdmin && !isReviewer) {
      return c.json({ message: '버전 이력을 조회할 권한이 없습니다.' }, 403);
    }

    const versions = await prisma.manualVersion.findMany({
      where: isOwner ? { manualId, userId: user.id } : { manualId },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({ versions });
  } catch (error) {
    return c.json({
      message: '버전 이력을 불러올 수 없습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

export default manual;

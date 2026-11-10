// ============================================================
// /api/manual/finalize — 연도별 통제항목 평가 최종결제 API
// ============================================================
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { logActivity } from '@/lib/activity';
import { requirePlan } from '@/lib/plan-guard';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));

  try {
    const finalization = await prisma.yearAssessmentFinalization.findUnique({
      where: {
        userId_year: {
          userId: session.user.id,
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
      where: { userId: session.user.id, year },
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

    return NextResponse.json({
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
    return NextResponse.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const body = await req.json();
  const { year, status, approvedBy, approverComment, addApproval } = body;

  if (!year || !status) {
    return NextResponse.json({ message: '연도와 상태는 필수입니다.' }, { status: 400 });
  }

  if (!['in_progress', 'completed', 'approved'].includes(status)) {
    return NextResponse.json({ message: '유효하지 않은 상태값입니다.' }, { status: 400 });
  }

  try {
    const existing = await prisma.yearAssessmentFinalization.findUnique({
      where: {
        userId_year: {
          userId: session.user.id,
          year,
        },
      },
    });

    const data: Record<string, unknown> = { status };
    if (status === 'approved') {
      data.approvedBy = approvedBy || session.user.name || session.user.email;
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
          userId: session.user.id,
          year,
          status,
          approvedBy: status === 'approved' ? (approvedBy || session.user.name || session.user.email) : null,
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
          userId: session.user.id,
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
      userId: session.user.id,
      type: 'MANUAL_UPDATE',
      action: status === 'approved' ? '통제항목 평가 최종결제' : '통제항목 평가 상태 변경',
      target: `${year}년`,
    });

    return NextResponse.json({ finalization });
  } catch (error) {
    return NextResponse.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

// PATCH: 최종 승인 되돌리기 (관리자 전용)
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자만 되돌리기를 실행할 수 있습니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { year } = body;
  if (!year) {
    return NextResponse.json({ message: '연도가 필요합니다.' }, { status: 400 });
  }

  try {
    const existing = await prisma.yearAssessmentFinalization.findUnique({
      where: { userId_year: { userId: session.user.id, year } },
      select: { id: true, status: true },
    });

    if (!existing || existing.status !== 'approved') {
      return NextResponse.json({ message: '승인된 상태가 아닙니다.' }, { status: 400 });
    }

    const finalization = await prisma.yearAssessmentFinalization.update({
      where: { id: existing.id },
      data: {
        status: 'in_progress',
        approvedBy: null,
        approvedAt: null,
        approverComment: null,
        revertedBy: session.user.name || session.user.email,
        revertedAt: new Date(),
      },
      include: { approvals: { orderBy: { approvedAt: 'desc' } } },
    });

    await logActivity({
      userId: session.user.id,
      type: 'MANUAL_UPDATE',
      action: '통제항목 평가 최종결제 되돌리기',
      target: `${year}년`,
    });

    return NextResponse.json({ finalization });
  } catch (error) {
    return NextResponse.json({
      message: '되돌리기 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

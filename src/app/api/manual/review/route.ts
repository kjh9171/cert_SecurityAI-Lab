// ============================================================
// /api/manual/review — 정보보호책임자 운영명세서 검토 API
// isSecurityOfficer 플래그가 true인 사용자가
// 같은 회사의 운영명세서를 검토(승인/반려)할 수 있다.
// ============================================================
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { notifySpecApproved, notifySpecRejected } from '@/lib/notifications';
import { requirePlan } from '@/lib/plan-guard';

// ============================================================
// GET — 검토 대상 운영명세서 목록/단건 조회
// 정보보호책임자(isSecurityOfficer)는 같은 회사 사용자의
// 운영명세서를 조회할 수 있다.
// - manualId 파라미터: 단건 조회 (모든 상태)
// - 파라미터 없음: submitted 상태 목록 조회
// ============================================================
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }
    const denied = await requirePlan('PRO');
    if (denied) return denied;

    const reviewer = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSecurityOfficer: true, company: true },
    });

    if (!reviewer?.isSecurityOfficer) {
      return NextResponse.json({ message: '검토 권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const manualId = searchParams.get('manualId');

    // 단건 조회: manualId가 주어지면 해당 명세서 반환 (모든 상태)
    if (manualId) {
      const manual = await prisma.operationManual.findUnique({
        where: { id: manualId },
        include: {
          user: { select: { id: true, name: true, email: true, company: true } },
          approver: { select: { id: true, name: true, email: true } },
        },
      });

      if (!manual) {
        return NextResponse.json({ message: '운영명세서를 찾을 수 없습니다.' }, { status: 404 });
      }

      // 같은 회사 사용자의 명세서만 조회 가능
      if (reviewer.company && manual.user.company !== reviewer.company) {
        return NextResponse.json({ message: '조회 권한이 없습니다.' }, { status: 403 });
      }

      return NextResponse.json({ manual });
    }

    // 목록 조회: 같은 회사의 submitted 상태 명세서 (본인 제외)
    const manuals = await prisma.operationManual.findMany({
      where: {
        status: 'submitted',
        userId: { not: session.user.id },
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

    return NextResponse.json({ manuals });
  } catch (error) {
    console.error('[Review GET Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

// ============================================================
// PATCH — 운영명세서 승인/반려 처리
// isSecurityOfficer가 submitted 상태의 명세서를
// published(승인) 또는 draft(반려)로 변경한다.
// ============================================================
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }
    const denied = await requirePlan('PRO');
    if (denied) return denied;

    const reviewer = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!reviewer?.isSecurityOfficer) {
      return NextResponse.json({ message: '검토 권한이 없습니다.' }, { status: 403 });
    }

    const { id, status, adminComment } = await req.json();

    if (!id || !status) {
      return NextResponse.json({ message: 'ID와 상태값이 필요합니다.' }, { status: 400 });
    }

    if (!['published', 'draft'].includes(status)) {
      return NextResponse.json({ message: '유효하지 않은 상태값입니다.' }, { status: 400 });
    }

    const manual = await prisma.operationManual.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!manual) {
      return NextResponse.json({ message: '운영명세서를 찾을 수 없습니다.' }, { status: 404 });
    }

    if (manual.status !== 'submitted') {
      return NextResponse.json({ message: `현재 상태(${manual.status})에서는 검토할 수 없습니다.` }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {
      status,
    };
    if (status === 'published') {
      updateData.approvedBy = session.user.name || session.user.email;
      updateData.approvedById = session.user.id;
      updateData.approvedAt = new Date();
      updateData.signature = `${session.user.name || session.user.email} (서명)`;
    } else if (status === 'draft') {
      updateData.rejectReason = adminComment || '검토 결과 반려';
    }

    const updated = await prisma.operationManual.update({
      where: { id },
      data: updateData,
    });

    // 알림 전송
    const controlName = manual.title;
    if (status === 'published') {
      await notifySpecApproved(manual.userId, id, controlName);
    } else {
      await notifySpecRejected(manual.userId, id, controlName, adminComment || '검토 결과 반려');
    }

    return NextResponse.json({ manual: updated });
  } catch (error) {
    console.error('[Review PATCH Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

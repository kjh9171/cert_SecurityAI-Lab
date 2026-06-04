import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';
import { logActivity } from '@/lib/activity';

export async function GET(req: Request) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(req.url);
    const year = searchParams.get('year');
    const userId = searchParams.get('userId');

    const where: Record<string, unknown> = {};
    if (year) where.year = parseInt(year);
    if (userId) where.userId = userId;

    if (guard.user?.role === 'MANAGER' && guard.user?.company) {
      const companyUsers = await prisma.user.findMany({
        where: { company: guard.user.company },
        select: { id: true },
      });
      where.userId = { in: companyUsers.map(u => u.id) };
    }

    const finalizations = await prisma.yearAssessmentFinalization.findMany({
      where,
      orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    return NextResponse.json({ finalizations });
  } catch (error) {
    console.error('Admin Finalize GET error:', error);
    return NextResponse.json({ message: '데이터를 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await adminRouteGuard('PATCH');
  if (!guard.allowed) return guard.response!;

  try {
    const body = await req.json();
    const { id, status, approvedBy, approverComment } = body;

    if (!id) {
      return NextResponse.json({ message: 'ID는 필수입니다.' }, { status: 400 });
    }

    if (status && !['in_progress', 'completed', 'approved'].includes(status)) {
      return NextResponse.json({ message: '유효하지 않은 상태값입니다.' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (status) updateData.status = status;
    if (approvedBy) updateData.approvedBy = approvedBy;
    if (approverComment !== undefined) updateData.approverComment = approverComment;
    if (status === 'approved') {
      updateData.approvedAt = new Date();
    }

    const finalization = await prisma.yearAssessmentFinalization.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    await logActivity({
      userId: guard.user!.id,
      type: 'ADMIN_ACTION',
      action: `최종결제 수정: ${finalization.user.name || finalization.user.email} - ${finalization.year}년`,
      target: id,
    });

    return NextResponse.json({ finalization });
  } catch (error) {
    console.error('Admin Finalize PATCH error:', error);
    return NextResponse.json({ message: '수정 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ message: 'ID는 필수입니다.' }, { status: 400 });
    }

    const finalization = await prisma.yearAssessmentFinalization.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!finalization) {
      return NextResponse.json({ message: '최종결제 기록을 찾을 수 없습니다.' }, { status: 404 });
    }

    await prisma.yearAssessmentFinalization.delete({ where: { id } });

    await logActivity({
      userId: guard.user!.id,
      type: 'ADMIN_ACTION',
      action: `최종결제 삭제: ${finalization.user.name || finalization.user.email} - ${finalization.year}년`,
      target: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin Finalize DELETE error:', error);
    return NextResponse.json({ message: '삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

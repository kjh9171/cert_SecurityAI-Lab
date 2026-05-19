import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendUserStatusChangeNotification } from '@/lib/telegram-notify';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ error: '사용자를 찾을 수 없습니다' }, { status: 404 });
    }

    const updateData: any = {};
    if (body.planType) updateData.planType = body.planType;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;

    const oldStatus = user.status;
    const newStatus = body.isActive === false ? 'INACTIVE' : (body.isActive === true ? 'ACTIVE' : oldStatus);

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    // 상태 변경 시 텔레그램 알림
    if (body.isActive !== undefined && oldStatus !== newStatus) {
      sendUserStatusChangeNotification(
        user.email,
        user.name || '미지정',
        oldStatus,
        newStatus,
        session.user.email || 'unknown'
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    }

    return NextResponse.json({ isActive: updated.isActive, planType: updated.planType });
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ error: '업데이트 실패' }, { status: 500 });
  }
}

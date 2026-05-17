import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendUserRoleChangeNotification } from '@/lib/telegram-notify';
import { logActivity } from '@/lib/activity-logger';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/users/[id]/role - 역할 변경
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
    const { role } = body;

    if (!role || !['USER', 'ADMIN', 'SUPER_ADMIN'].includes(role)) {
      return NextResponse.json({ error: '유효하지 않은 역할입니다' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: '사용자를 찾을 수 없습니다' }, { status: 404 });
    }

    if (id === session.user.id) {
      return NextResponse.json({ error: '자기 자신의 역할은 변경할 수 없습니다' }, { status: 403 });
    }

    if (user.role === 'SUPER_ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '슈퍼 관리자의 역할은 변경할 수 없습니다' }, { status: 403 });
    }

    const oldRole = user.role;
    const updated = await prisma.user.update({
      where: { id },
      data: { role },
    });

    // 텔레그램 알림
    sendUserRoleChangeNotification(
      user.email,
      user.name || '미지정',
      oldRole,
      role,
      session.user.email || 'unknown'
    ).catch(err => console.error('텔레그램 알림 실패:', err));

    // 활동 로그 기록
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    await logActivity({
      userId: session.user.id,
      userName: session.user.name || undefined,
      userEmail: session.user.email || undefined,
      actionType: 'USER_ROLE_CHANGE',
      targetResource: 'USER',
      targetId: user.id,
      ipAddress,
      userAgent: request.headers.get('user-agent') || undefined,
      method: 'PATCH',
      statusCode: 200,
      metadata: {
        oldRole,
        newRole: role,
        targetUserEmail: user.email,
        targetUserName: user.name,
      },
    });

    return NextResponse.json({
      success: true,
      role: updated.role,
    });
  } catch (error) {
    console.error('Failed to change user role:', error);
    return NextResponse.json({ error: '역할 변경 실패' }, { status: 500 });
  }
}
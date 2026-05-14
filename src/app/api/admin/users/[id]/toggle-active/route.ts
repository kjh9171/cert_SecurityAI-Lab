import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/users/[id]/toggle-active - 활성/비활성 토글
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: '사용자를 찾을 수 없습니다' }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        isActive: !user.isActive,
      },
    });

    return NextResponse.json({
      success: true,
      isActive: updated.isActive,
    });
  } catch (error) {
    console.error('Failed to toggle user active status:', error);
    return NextResponse.json({ error: '사용자 상태 변경 실패' }, { status: 500 });
  }
}
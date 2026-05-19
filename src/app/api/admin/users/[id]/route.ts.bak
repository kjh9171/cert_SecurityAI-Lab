import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT: 사용자 정보 수정 (이름, 이메일, 비밀번호, 역할, 상태)
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, email, role, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: '사용자 ID가 필요합니다' }, { status: 400 });
    }

    // 이메일 중복 확인
    if (email) {
      const existing = await prisma.user.findFirst({
        where: { email, NOT: { id } },
      });
      if (existing) {
        return NextResponse.json({ error: '이미 존재하는 이메일입니다' }, { status: 409 });
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        name,
        email,
        role,
        isActive,
      },
    });

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ error: '사용자 수정 실패' }, { status: 500 });
  }
}

// DELETE: 사용자 삭제
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: '사용자 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.user.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '사용자가 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete user:', error);
    return NextResponse.json({ error: '사용자 삭제 실패' }, { status: 500 });
  }
}

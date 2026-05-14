import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT: 정책 수정 (개인정보처리방침, 이용약관 등)
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, title, content, type, version, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: '정책 ID가 필요합니다' }, { status: 400 });
    }

    const policy = await prisma.policy.update({
      where: { id },
      data: {
        title,
        content,
        type,
        version,
        isActive,
      },
    });

    return NextResponse.json(policy);
  } catch (error) {
    console.error('Failed to update policy:', error);
    return NextResponse.json({ error: '정책 수정 실패' }, { status: 500 });
  }
}

// DELETE: 정책 삭제
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: '정책 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.policy.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '정책이 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete policy:', error);
    return NextResponse.json({ error: '정책 삭제 실패' }, { status: 500 });
  }
}

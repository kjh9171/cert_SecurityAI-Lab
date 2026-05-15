import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = params;
    const body = await request.json();
    const { title, content, isActive, publishStartAt, publishEndAt } = body;

    const policy = await prisma.policy.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        ...(isActive !== undefined && { isActive }),
        publishStartAt: publishStartAt !== undefined ? (publishStartAt ? new Date(publishStartAt) : null) : undefined,
        publishEndAt: publishEndAt !== undefined ? (publishEndAt ? new Date(publishEndAt) : null) : undefined,
      },
    });

    return NextResponse.json(policy);
  } catch (error) {
    console.error('Failed to update policy:', error);
    return NextResponse.json({ error: '정책 수정 실패' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = params;

    await prisma.policy.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '정책이 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete policy:', error);
    return NextResponse.json({ error: '정책 삭제 실패' }, { status: 500 });
  }
}

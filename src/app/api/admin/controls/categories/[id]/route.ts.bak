import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, order } = body;

    const updated = await prisma.controlCategory.update({
      where: { id },
      data: { ...(name !== undefined && { name }), ...(description !== undefined && { description }), ...(order !== undefined && { order }) },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update category:', error);
    return NextResponse.json({ error: '카테고리 수정 실패' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    await prisma.controlCategory.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete category:', error);
    return NextResponse.json({ error: '카테고리 삭제 실패' }, { status: 500 });
  }
}

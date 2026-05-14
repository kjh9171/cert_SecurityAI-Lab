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
    const { title, content, category, isPinned, isPublic, reply, contactEmail } = body;

    const post = await prisma.board.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: '게시물을 찾을 수 없습니다' }, { status: 404 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const updateCategory: string | undefined = validCategories.includes(category) ? category : undefined;

    const updated = await prisma.board.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(content && { content }),
        ...(updateCategory && { category: updateCategory }),
        ...(isPinned !== undefined && { isPinned }),
        ...(isPublic !== undefined && { isPublic }),
        ...(reply !== undefined && { reply }),
        ...(contactEmail !== undefined && { contactEmail }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update board post:', error);
    return NextResponse.json({ error: '게시물 수정 실패' }, { status: 500 });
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

    const post = await prisma.board.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: '게시물을 찾을 수 없습니다' }, { status: 404 });
    }

    await prisma.board.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete board post:', error);
    return NextResponse.json({ error: '게시물 삭제 실패' }, { status: 500 });
  }
}

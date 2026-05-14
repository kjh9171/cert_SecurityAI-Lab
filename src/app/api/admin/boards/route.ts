import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST /api/admin/boards - 게시물 생성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, content, category, isPinned, isPublic } = body;

    if (!title || !content) {
      return NextResponse.json({ error: '제목과 내용은 필수입니다' }, { status: 400 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const postCategory = validCategories.includes(category) ? category : 'NOTICE';

    const post = await prisma.board.create({
      data: {
        title,
        content,
        category: postCategory,
        isPinned: isPinned ?? false,
        isPublic: isPublic ?? true,
        viewCount: 0,
        userId: session.user.id,
      },
    });

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    console.error('Failed to create board post:', error);
    return NextResponse.json({ error: '게시물 생성 실패' }, { status: 500 });
  }
}

// PATCH /api/admin/boards/[id] - 게시물 수정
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
    const body = await request.json();
    const { title, content, category, isPinned, isPublic } = body;

    const post = await prisma.board.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: '게시물을 찾을 수 없습니다' }, { status: 404 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const updateCategory = validCategories.includes(category!) ? category : undefined;

    const updated = await prisma.board.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(content && { content }),
        ...(updateCategory && { category: updateCategory }),
        ...(isPinned !== undefined && { isPinned }),
        ...(isPublic !== undefined && { isPublic }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update board post:', error);
    return NextResponse.json({ error: '게시물 수정 실패' }, { status: 500 });
  }
}

// DELETE /api/admin/boards/[id] - 게시물 삭제
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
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
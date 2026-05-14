import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT: 게시물 정보 수정 (제목, 내용, 카테고리, 공개여부, 고정여부)
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, title, content, category, isPinned, isPublic } = body;

    if (!id) {
      return NextResponse.json({ error: '게시물 ID가 필요합니다' }, { status: 400 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const postCategory = validCategories.includes(category) ? category : 'NOTICE';

    const post = await prisma.board.update({
      where: { id },
      data: {
        title,
        content,
        category: postCategory,
        isPinned,
        isPublic,
      },
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error('Failed to update board post:', error);
    return NextResponse.json({ error: '게시물 수정 실패' }, { status: 500 });
  }
}

// DELETE: 게시물 삭제
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: '게시물 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.board.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '게시물이 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete board post:', error);
    return NextResponse.json({ error: '게시물 삭제 실패' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST: 답글 작성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { postId, content, isAnonymous } = body;

    if (!postId || !content) {
      return NextResponse.json({ error: 'postId와 내용은 필수입니다' }, { status: 400 });
    }

    // 게시물 확인
    const post = await prisma.board.findUnique({ where: { id: postId } });
    if (!post) {
      return NextResponse.json({ error: '게시물을 찾을 수 없습니다' }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        content,
        isAnonymous: isAnonymous ?? false,
      },
    });

    return NextResponse.json({
      id: comment.id,
      postId: comment.postId,
      content: comment.content,
      isAnonymous: comment.isAnonymous,
      createdAt: comment.createdAt.toISOString(),
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to create comment:', error);
    return NextResponse.json({ error: '답글 생성 실패' }, { status: 500 });
  }
}

// GET: 게시물의 답글 목록
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const url = new URL(request.url);
    const postId = url.searchParams.get('postId');

    if (!postId) {
      return NextResponse.json({ error: 'postId가 필요합니다' }, { status: 400 });
    }

    const comments = await prisma.comment.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' },
    });

    const formattedComments = comments.map(c => ({
      id: c.id,
      postId: c.postId,
      content: c.content,
      isAnonymous: c.isAnonymous,
      createdAt: c.createdAt.toISOString(),
    }));

    return NextResponse.json(formattedComments);
  } catch (error) {
    console.error('Failed to fetch comments:', error);
    return NextResponse.json({ error: '답글 조회 실패' }, { status: 500 });
  }
}

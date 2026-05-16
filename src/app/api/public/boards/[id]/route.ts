import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: Props) {
  try {
    const { id } = await params;

    const post = await prisma.board.findUnique({
      where: { id },
      include: { author: { select: { name: true } } },
    });

    if (!post) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다' }, { status: 404 });
    }

    // QNA 비공개 글은 접근 제한 (NOTICE는 공개)
    if (post.category === 'QNA' && !post.isPublic) {
      return NextResponse.json({ error: '접근 권한이 없습니다' }, { status: 403 });
    }

    return NextResponse.json({
      id: post.id,
      title: post.title,
      content: post.content,
      authorName: post.author?.name || '관리자',
      category: post.category,
      isPinned: post.isPinned,
      createdAt: post.createdAt.toISOString(),
      reply: post.reply,
    });
  } catch (error) {
    console.error('Failed to fetch public post:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const posts = await prisma.board.findMany({
      include: { author: true },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    });

    const formattedPosts = posts.map(post => ({
      id: post.id,
      title: post.title,
      content: post.content,
      authorName: post.author?.name || post.userId,
      authorEmail: post.author?.email || '',
      category: post.category,
      isPinned: post.isPinned,
      isPublic: post.isPublic,
      viewCount: post.viewCount,
      commentCount: 0,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt?.toISOString() || post.createdAt.toISOString(),
    }));

    return NextResponse.json(formattedPosts);
  } catch (error) {
    console.error('Failed to fetch posts:', error);
    return NextResponse.json({ error: '게시물 조회 실패' }, { status: 500 });
  }
}
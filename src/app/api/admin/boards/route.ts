import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: 게시물 목록 조회 (답글 수량 포함)
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const posts = await prisma.board.findMany({
      include: { 
        author: { select: { name: true, email: true } },
        comments: true,
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });

    const formatted = posts.map(p => ({
      id: p.id,
      title: p.title,
      content: p.content,
      authorName: p.author?.name || 'Unknown',
      authorEmail: p.author?.email || '',
      category: p.category,
      isPinned: p.isPinned,
      isPublic: p.isPublic,
      viewCount: p.viewCount,
      commentCount: p.comments.length,
      reply: p.reply,
      contactEmail: p.contactEmail,
      publishStartAt: p.publishStartAt?.toISOString() || null,
      publishEndAt: p.publishEndAt?.toISOString() || null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Failed to fetch boards:', error);
    return NextResponse.json({ error: '게시물 조회 실패' }, { status: 500 });
  }
}

// POST: 게시물 생성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, content, category, isPinned, isPublic, publishStartAt, publishEndAt } = body;

    if (!title || !content) {
      return NextResponse.json({ error: '제목과 내용은 필수입니다' }, { status: 400 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const postCategory = validCategories.includes(category) ? category : 'NOTICE';

    const post = await prisma.$transaction(async (tx) => {
      const newPost = await tx.board.create({
        data: {
          title,
          content,
          category: postCategory,
          isPinned: isPinned ?? false,
          isPublic: isPublic ?? true,
          viewCount: 0,
          userId: session.user.id,
          publishStartAt: publishStartAt ? new Date(publishStartAt) : null,
          publishEndAt: publishEndAt ? new Date(publishEndAt) : null,
        },
      });

      // 공지사항인 경우 모든 사용자에게 알림 생성
      if (postCategory === 'NOTICE') {
        const users = await tx.user.findMany({
          where: { status: 'ACTIVE' },
          select: { id: true }
        });

        if (users.length > 0) {
          await tx.notification.createMany({
            data: users.map(u => ({
              userId: u.id,
              title: '📢 새로운 공지사항이 등록되었습니다',
              message: title,
              type: 'INFO',
              link: `/boards/${newPost.id}`,
            }))
          });
        }
      }

      return newPost;
    });

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    console.error('Failed to create board post:', error);
    return NextResponse.json({ error: '게시물 생성 실패' }, { status: 500 });
  }
}

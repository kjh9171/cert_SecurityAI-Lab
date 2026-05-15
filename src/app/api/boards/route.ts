import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendBoardInquiryNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN';
    const userId = session?.user?.id;

    // QNA 비공개 글: 작성자 또는 관리자만 볼 수 있도록 DB 레벨에서 필터링
    const boards = await prisma.board.findMany({
      where: {
        OR: [
          // 공개 글은 모두 조회 가능 (NOTICE, FAQ, REVIEW, 공개 QNA)
          { isPublic: true },
          // 비공개 QNA는 작성자 또는 관리자만
          { isPublic: false, userId: userId || '' },
          // 관리자는 모든 글 조회 가능
          ...(isAdmin ? [{ isPublic: false }] : []),
        ],
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 100,
      include: { author: { select: { name: true, email: true } } },
    });

    const mapped = boards
      .filter(b => {
        if (category && b.category !== category) return false;
        return true;
      })
      .map(b => ({
        id: b.id,
        title: b.title,
        content: b.content,
        authorName: b.author?.name || '알 수 없음',
        authorEmail: b.author?.email || '',
        category: b.category,
        isPinned: b.isPinned,
        isPublic: b.isPublic,
        viewCount: b.viewCount,
        createdAt: b.createdAt.toISOString(),
        reply: b.reply,
        contactEmail: b.contactEmail,
        userId: b.userId,
      }));

    return NextResponse.json(mapped);
  } catch (error) {
    console.error('Failed to fetch boards:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const { title, content, category, isPublic } = body;

    if (!title || !content) {
      return NextResponse.json({ error: '제목과 내용은 필수입니다' }, { status: 400 });
    }

    const validCategories = ['QNA', 'REVIEW'];
    const finalCategory = validCategories.includes(category) ? category : 'QNA';

    let finalIsPublic: boolean;
    if (isPublic !== undefined) {
      finalIsPublic = isPublic;
    } else {
      finalIsPublic = finalCategory === 'REVIEW';
    }

    const post = await prisma.board.create({
      data: {
        userId: session.user.id,
        title,
        content,
        category: finalCategory,
        isPublic: finalIsPublic,
        isPinned: false,
      },
    });

    if (finalCategory === 'QNA') {
      sendBoardInquiryNotification(
        session.user.email || '',
        session.user.name || '사용자',
        title,
        post.id
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error('Failed to create post:', error);
    return NextResponse.json({ error: '작성 실패' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const boards = await prisma.board.findMany({
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 100,
      include: { author: { select: { name: true, email: true } } },
    });

    const mapped = boards.map(b => ({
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
    const { title, content, category } = body;

    if (!title || !content) {
      return NextResponse.json({ error: '제목과 내용은 필수입니다' }, { status: 400 });
    }

    const validCategories = ['QNA', 'REVIEW'];
    const finalCategory = validCategories.includes(category) ? category : 'QNA';

    const post = await prisma.board.create({
      data: {
        userId: session.user.id,
        title,
        content,
        category: finalCategory,
        isPublic: category === 'REVIEW',
        isPinned: false,
      },
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error('Failed to create post:', error);
    return NextResponse.json({ error: '작성 실패' }, { status: 500 });
  }
}

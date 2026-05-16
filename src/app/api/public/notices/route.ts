import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const now = new Date();
    
    const notices = await prisma.board.findMany({
      where: {
        category: 'NOTICE',
        isPublic: true,
        OR: [
          { publishStartAt: null, publishEndAt: null },
          { publishStartAt: { lte: now }, publishEndAt: null },
          { publishStartAt: null, publishEndAt: { gte: now } },
          { publishStartAt: { lte: now }, publishEndAt: { gte: now } },
        ],
      },
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' },
      ],
      take: 5,
      select: {
        id: true,
        title: true,
        createdAt: true,
      },
    });

    return NextResponse.json(notices);
  } catch (error) {
    console.error('Failed to fetch public notices:', error);
    return NextResponse.json({ error: '공지사항 조회 실패' }, { status: 500 });
  }
}

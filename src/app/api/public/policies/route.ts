import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    if (!type) {
      return NextResponse.json({ error: '타입은 필수입니다' }, { status: 400 });
    }

    const now = new Date();

    const policy = await prisma.policy.findFirst({
      where: {
        type,
        isActive: true,
        OR: [
          {
            publishStartAt: null,
            publishEndAt: null,
          },
          {
            publishStartAt: { lte: now },
            publishEndAt: null,
          },
          {
            publishStartAt: null,
            publishEndAt: { gte: now },
          },
          {
            publishStartAt: { lte: now },
            publishEndAt: { gte: now },
          },
        ],
      },
      orderBy: { version: 'desc' },
    });

    if (!policy) {
      return NextResponse.json({ error: '공개된 정책이 없습니다' }, { status: 404 });
    }

    return NextResponse.json(policy);
  } catch (error) {
    console.error('Failed to fetch public policy:', error);
    return NextResponse.json({ error: '정책 조회 실패' }, { status: 500 });
  }
}

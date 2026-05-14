import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST: 운영명세서 항목 생성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, category, order, isActive } = body;

    if (!name) {
      return NextResponse.json({ error: '이름은 필수입니다' }, { status: 400 });
    }

    const tcItem = await prisma.tCItem.create({
      data: {
        name,
        description,
        category: category || 'DEFAULT',
        order: order ?? 0,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(tcItem, { status: 201 });
  } catch (error) {
    console.error('Failed to create TC item:', error);
    return NextResponse.json({ error: 'TC 항목 생성 실패' }, { status: 500 });
  }
}

// GET: 운영명세서 목록 조회
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const tcItems = await prisma.tCItem.findMany({
      orderBy: { order: 'asc' },
    });

    return NextResponse.json(tcItems);
  } catch (error) {
    console.error('Failed to fetch TC items:', error);
    return NextResponse.json({ error: 'TC 항목 조회 실패' }, { status: 500 });
  }
}

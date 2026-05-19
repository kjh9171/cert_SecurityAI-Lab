import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const items = await prisma.controlItem.findMany({
      include: { category: { select: { name: true } } },
      orderBy: [{ categoryId: 'asc' }, { order: 'asc' }],
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error('Failed to fetch control items:', error);
    return NextResponse.json({ error: '통제항목 조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { categoryId, name, standard, description, order } = body;

    if (!categoryId || !name) {
      return NextResponse.json({ error: '카테고리와 항목명은 필수입니다' }, { status: 400 });
    }

    const item = await prisma.controlItem.create({
      data: { categoryId, name, standard, description, order: order || 0 },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Failed to create control item:', error);
    return NextResponse.json({ error: '통제항목 생성 실패' }, { status: 500 });
  }
}

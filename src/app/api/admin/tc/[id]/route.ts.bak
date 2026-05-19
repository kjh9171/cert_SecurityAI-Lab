import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT: 운영명세서 항목 수정
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, description, category, order, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: '항목 ID가 필요합니다' }, { status: 400 });
    }

    const tcItem = await prisma.tCItem.update({
      where: { id },
      data: {
        name,
        description,
        category,
        order,
        isActive,
      },
    });

    return NextResponse.json(tcItem);
  } catch (error) {
    console.error('Failed to update TC item:', error);
    return NextResponse.json({ error: 'TC 항목 수정 실패' }, { status: 500 });
  }
}

// DELETE: 운영명세서 항목 삭제
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: '항목 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.tCItem.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'TC 항목이 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete TC item:', error);
    return NextResponse.json({ error: 'TC 항목 삭제 실패' }, { status: 500 });
  }
}

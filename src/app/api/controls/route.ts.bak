import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const categories = await prisma.controlCategory.findMany({
      orderBy: { order: 'asc' },
      include: {
        items: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
          include: {
            userStatuses: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    const result = categories.map(cat => ({
      ...cat,
      items: cat.items.map(item => ({
        ...item,
        userStatus: item.userStatuses[0] || null,
        userStatuses: undefined,
      })),
    }));

    return NextResponse.json({ categories: result });
  } catch (error) {
    console.error('Failed to fetch controls:', error);
    return NextResponse.json({ error: '통제항목 조회 실패' }, { status: 500 });
  }
}

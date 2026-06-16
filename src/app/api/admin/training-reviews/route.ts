import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20')));
    const skip = (page - 1) * pageSize;

    const [reviews, totalCount] = await Promise.all([
      prisma.trainingReview.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.trainingReview.count(),
    ]);

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch training reviews:', error);
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.trainingReview.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '리뷰를 찾을 수 없습니다.' }, { status: 404 });
    }

    await prisma.trainingReview.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete training review:', error);
    return NextResponse.json({ error: '리뷰 삭제에 실패했습니다.' }, { status: 500 });
  }
}

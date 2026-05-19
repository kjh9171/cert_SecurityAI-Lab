/**
 * 사용자 활동 로그 조회 API
 * GET /api/admin/users/[id]/activity
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (!currentUser || !['ADMIN', 'SUPER_ADMIN'].includes(currentUser.role)) {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const actionType = searchParams.get('actionType') || undefined;

    const where: any = { userId: params.id };
    if (actionType) {
      where.actionType = actionType;
    }

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.activityLog.count({ where }),
    ]);

    const actionTypeStats = await prisma.activityLog.groupBy({
      by: ['actionType'],
      where: { userId: params.id },
      _count: { actionType: true },
      orderBy: { _count: { actionType: 'desc' } },
    });

    return NextResponse.json({
      logs,
      total,
      pagination: { limit, offset, hasMore: offset + limit < total },
      stats: actionTypeStats.map(s => ({
        actionType: s.actionType,
        count: s._count.actionType,
      })),
    });

  } catch (error) {
    console.error('Activity log fetch error:', error);
    return NextResponse.json(
      { error: '활동 로그 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

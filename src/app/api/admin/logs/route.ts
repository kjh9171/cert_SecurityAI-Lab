import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '30')));
    const type = searchParams.get('type') || '';
    const userId = searchParams.get('userId') || '';
    const search = searchParams.get('search') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const sortDir = searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc';

    // Build where clause
    const where: Record<string, unknown> = {};

    if (type) {
      where.type = type;
    }

    if (userId) {
      where.userId = userId;
    }

    // Date range filter
    const dateFilter: Record<string, Date> = {};
    if (dateFrom) dateFilter.gte = new Date(dateFrom);
    if (dateTo) dateFilter.lte = new Date(dateTo + 'T23:59:59.999Z');
    if (Object.keys(dateFilter).length > 0) {
      where.createdAt = dateFilter;
    }

    // Search filter (searches action, target, user agent)
    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { target: { contains: search, mode: 'insensitive' } },
        { ip: { contains: search } },
      ];
    }

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where: where as any,
        orderBy: { createdAt: sortDir },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, role: true, plan: true } },
        },
      }),
      prisma.activityLog.count({ where: where as any }),
    ]);

    // Get unique log types and users for filter dropdowns
    const [logTypes, activeUsers] = await Promise.all([
      prisma.activityLog.groupBy({ by: ['type'], _count: { id: true }, orderBy: { _count: { id: 'desc' } } }),
      prisma.activityLog.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        select: { userId: true, user: { select: { id: true, name: true, email: true } } },
        distinct: ['userId'],
      }),
    ]);

    return NextResponse.json({
      logs,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      filters: {
        types: logTypes.map(t => ({ type: t.type, count: t._count.id })),
        users: activeUsers
          .filter(u => u.user)
          .map(u => ({ id: u.userId, name: u.user.name, email: u.user.email })),
      },
    });
  } catch (error) {
    console.error('Admin logs API error:', error);
    return NextResponse.json({ message: '로그를 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

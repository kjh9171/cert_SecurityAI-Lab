import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '50')));
    const model = searchParams.get('model');
    const operation = searchParams.get('operation');
    const status = searchParams.get('status');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};

    if (model) where.model = model;
    if (operation) where.operation = operation;
    if (status) where.status = status;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) (where.createdAt as Record<string, unknown>).gte = new Date(dateFrom);
      if (dateTo) (where.createdAt as Record<string, unknown>).lte = new Date(dateTo);
    }

    const [logs, totalCount] = await Promise.all([
      prisma.aIUsageLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, plan: true } },
        },
      }),
      prisma.aIUsageLog.count({ where }),
    ]);

    // Calculate summary stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayStats, monthlyStats, modelStats] = await Promise.all([
      prisma.aIUsageLog.aggregate({
        where: { createdAt: { gte: today, lt: tomorrow } },
        _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
        _count: true,
      }),
      prisma.aIUsageLog.aggregate({
        where: { createdAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) } },
        _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
        _count: true,
      }),
      prisma.aIUsageLog.groupBy({
        by: ['model'],
        _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
        _count: true,
        orderBy: { _sum: { estimatedCostUsd: 'desc' } },
      }),
    ]);

    return NextResponse.json({
      logs,
      pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) },
      summary: {
        today: {
          requests: todayStats._count || 0,
          inputTokens: todayStats._sum.inputTokens || 0,
          outputTokens: todayStats._sum.outputTokens || 0,
          costUsd: todayStats._sum.estimatedCostUsd || 0,
        },
        thisMonth: {
          requests: monthlyStats._count || 0,
          inputTokens: monthlyStats._sum.inputTokens || 0,
          outputTokens: monthlyStats._sum.outputTokens || 0,
          costUsd: monthlyStats._sum.estimatedCostUsd || 0,
        },
        byModel: modelStats.map(m => ({
          model: m.model,
          requests: m._count,
          inputTokens: m._sum.inputTokens || 0,
          outputTokens: m._sum.outputTokens || 0,
          costUsd: m._sum.estimatedCostUsd || 0,
        })),
      },
    });
  } catch (error) {
    console.error('[Get AI Usage Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
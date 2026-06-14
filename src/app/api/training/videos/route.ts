import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const query = searchParams.get('q');

    const where: Prisma.TrainingVideoWhereInput = { isPublished: true };
    if (category) {
      where.category = category;
    }
    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ];
    }

    const [featured, videos, categories] = await Promise.all([
      prisma.trainingVideo.findFirst({
        where: { isPublished: true, isFeatured: true },
      }),
      prisma.trainingVideo.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
      }),
      prisma.trainingVideo.groupBy({
        by: ['category'],
        where: { isPublished: true, category: { not: null } },
        _count: { category: true },
      }),
    ]);

    return NextResponse.json({
      featured,
      videos,
      categories: categories.map((c) => ({
        name: c.category,
        count: c._count.category,
      })),
    });
  } catch (error) {
    console.error('Failed to fetch training videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

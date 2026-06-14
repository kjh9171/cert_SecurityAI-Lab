import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const [featured, videos] = await Promise.all([
      prisma.trainingVideo.findFirst({
        where: { isPublished: true, isFeatured: true },
      }),
      prisma.trainingVideo.findMany({
        where: { isPublished: true },
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
      }),
    ]);

    return NextResponse.json({ featured, videos });
  } catch (error) {
    console.error('Failed to fetch training videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

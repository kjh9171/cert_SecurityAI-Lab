import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const videos = await prisma.trainingVideo.findMany({
      orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
    });
    return NextResponse.json(videos);
  } catch (error) {
    console.error('Failed to fetch training videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}
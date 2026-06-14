import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

// GET /api/training/progress?videoIds=id1,id2,id3
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증 필요' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const videoIdsParam = searchParams.get('videoIds');

    const where: Prisma.UserTrainingProgressWhereInput = { userId: session.user.id };
    if (videoIdsParam) {
      const videoIds = videoIdsParam.split(',').filter(Boolean);
      if (videoIds.length > 0) {
        where.videoId = { in: videoIds };
      }
    }

    const progress = await prisma.userTrainingProgress.findMany({ where });
    return NextResponse.json(progress);
  } catch (error) {
    console.error('Failed to fetch training progress:', error);
    return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
  }
}

// POST /api/training/progress
// Body: { videoId: string, completed?: boolean }
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증 필요' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { videoId, completed } = body;

    if (!videoId) {
      return NextResponse.json({ error: 'videoId가 필요합니다.' }, { status: 400 });
    }

    const progress = await prisma.userTrainingProgress.upsert({
      where: {
        userId_videoId: {
          userId: session.user.id,
          videoId,
        },
      },
      update: {
        completed: completed !== undefined ? completed : true,
        watchedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        videoId,
        completed: completed !== undefined ? completed : true,
      },
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error('Failed to update training progress:', error);
    return NextResponse.json({ error: 'Failed to update progress' }, { status: 500 });
  }
}

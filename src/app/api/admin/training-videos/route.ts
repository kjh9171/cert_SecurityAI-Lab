import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') || '20')));
    const skip = (page - 1) * pageSize;

    const [videos, totalCount] = await Promise.all([
      prisma.trainingVideo.findMany({
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: pageSize,
      }),
      prisma.trainingVideo.count(),
    ]);

    return NextResponse.json({
      videos,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch training videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, youtubeUrl, description, isFeatured = false, order = 0 } = body;

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 });
    }
    if (!youtubeUrl || typeof youtubeUrl !== 'string' || youtubeUrl.trim().length === 0) {
      return NextResponse.json({ error: 'YouTube URL을 입력해주세요.' }, { status: 400 });
    }

    // Extract video ID from YouTube URL
    const videoIdMatch = youtubeUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (!videoIdMatch) {
      return NextResponse.json({ error: '유효한 YouTube URL을 입력해주세요.' }, { status: 400 });
    }

    const video = await prisma.trainingVideo.create({
      data: {
        title: title.trim(),
        youtubeUrl: youtubeUrl.trim(),
        description: description?.trim() || null,
        isFeatured: Boolean(isFeatured),
        order: Number(order),
      },
    });

    return NextResponse.json(video, { status: 201 });
  } catch (error) {
    console.error('Failed to create training video:', error);
    return NextResponse.json({ error: '비디오 등록에 실패했습니다.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, youtubeUrl, description, isFeatured, order } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID가 필요합니다.' }, { status: 400 });
    }

    const updateData: any = {};
    if (title !== undefined) {
      if (!title || typeof title !== 'string' || title.trim().length === 0) {
        return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 });
      }
      updateData.title = title.trim();
    }
    if (youtubeUrl !== undefined) {
      if (!youtubeUrl || typeof youtubeUrl !== 'string' || youtubeUrl.trim().length === 0) {
        return NextResponse.json({ error: 'YouTube URL을 입력해주세요.' }, { status: 400 });
      }
      // Extract video ID from YouTube URL
      const videoIdMatch = youtubeUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (!videoIdMatch) {
        return NextResponse.json({ error: '유효한 YouTube URL을 입력해주세요.' }, { status: 400 });
      }
      updateData.youtubeUrl = youtubeUrl.trim();
    }
    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }
    if (isFeatured !== undefined) {
      updateData.isFeatured = Boolean(isFeatured);
    }
    if (order !== undefined) {
      updateData.order = Number(order);
    }

    const video = await prisma.trainingVideo.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(video);
  } catch (error) {
    console.error('Failed to update training video:', error);
    return NextResponse.json({ error: '비디오 수정에 실패했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID가 필요합니다.' }, { status: 400 });
    }

    await prisma.trainingVideo.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete training video:', error);
    return NextResponse.json({ error: '비디오 삭제에 실패했습니다.' }, { status: 500 });
  }
}
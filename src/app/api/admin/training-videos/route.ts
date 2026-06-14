import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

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
  const guard = await adminRouteGuard('POST');
  if (!guard.allowed) return guard.response!;

  try {
    const body = await request.json();
    const { title, youtubeUrl, description, isFeatured = false, order = 0, isPublished = true } = body;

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

    // If setting as featured, unset any existing featured video
    if (isFeatured) {
      await prisma.trainingVideo.updateMany({
        where: { isFeatured: true },
        data: { isFeatured: false },
      });
    }

    const video = await prisma.trainingVideo.create({
      data: {
        title: title.trim(),
        youtubeUrl: youtubeUrl.trim(),
        description: description?.trim() || null,
        isFeatured: Boolean(isFeatured),
        order: Number(order),
        isPublished: Boolean(isPublished),
      },
    });

    return NextResponse.json(video, { status: 201 });
  } catch (error) {
    console.error('Failed to create training video:', error);
    return NextResponse.json({ error: '비디오 등록에 실패했습니다.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const guard = await adminRouteGuard('PATCH');
  if (!guard.allowed) return guard.response!;

  try {
    const body = await request.json();
    const { id, title, youtubeUrl, description, isFeatured, order, isPublished } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '비디오를 찾을 수 없습니다.' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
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
      // If setting as featured, unset any other featured video
      if (isFeatured) {
        await prisma.trainingVideo.updateMany({
          where: { isFeatured: true, id: { not: id } },
          data: { isFeatured: false },
        });
      }
      updateData.isFeatured = Boolean(isFeatured);
    }
    if (order !== undefined) {
      updateData.order = Number(order);
    }
    if (isPublished !== undefined) {
      updateData.isPublished = Boolean(isPublished);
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
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '비디오를 찾을 수 없습니다.' }, { status: 404 });
    }

    await prisma.trainingVideo.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete training video:', error);
    return NextResponse.json({ error: '비디오 삭제에 실패했습니다.' }, { status: 500 });
  }
}

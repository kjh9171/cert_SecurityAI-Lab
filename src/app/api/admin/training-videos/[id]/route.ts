import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const guard = await adminRouteGuard('PATCH');
  if (!guard.allowed) return guard.response!;

  try {
    const { id } = params;
    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '비디오를 찾을 수 없습니다.' }, { status: 404 });
    }

    const body = await req.json();
    const { title, youtubeUrl, description, isFeatured, order, isPublished } = body;

    // If setting as featured, unset any other featured video
    if (isFeatured === true) {
      await prisma.trainingVideo.updateMany({
        where: { isFeatured: true, id: { not: id } },
        data: { isFeatured: false },
      });
    }

    const video = await prisma.trainingVideo.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(youtubeUrl !== undefined && { youtubeUrl: youtubeUrl.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(isFeatured !== undefined && { isFeatured }),
        ...(order !== undefined && { order }),
        ...(isPublished !== undefined && { isPublished }),
      },
    });

    return NextResponse.json(video);
  } catch (error) {
    console.error('Failed to update training video:', error);
    return NextResponse.json({ error: '비디오 수정에 실패했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;

  try {
    const { id } = params;
    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '비디오를 찾을 수 없습니다.' }, { status: 404 });
    }

    await prisma.trainingVideo.delete({ where: { id } });

    return NextResponse.json({ message: '비디오가 삭제되었습니다.' });
  } catch (error) {
    console.error('Failed to delete training video:', error);
    return NextResponse.json({ error: '비디오 삭제에 실패했습니다.' }, { status: 500 });
  }
}

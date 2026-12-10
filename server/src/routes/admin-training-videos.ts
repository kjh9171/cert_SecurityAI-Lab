import { Hono, type Context } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

const adminTrainingVideos = new Hono();

adminTrainingVideos.use('*', requireSession);

function requireAdmin(c: Context): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

// GET /api/admin/training-videos
adminTrainingVideos.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const page = Math.max(1, parseInt(c.req.query('page') || '1'));
    const pageSize = Math.min(50, Math.max(1, parseInt(c.req.query('pageSize') || '20')));
    const skip = (page - 1) * pageSize;

    const [videos, totalCount] = await Promise.all([
      prisma.trainingVideo.findMany({
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: pageSize,
      }),
      prisma.trainingVideo.count(),
    ]);

    return c.json({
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
    return c.json({ error: 'Failed to fetch videos' }, 500);
  }
});

// POST /api/admin/training-videos
adminTrainingVideos.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const body = await c.req.json();
    const { title, youtubeUrl, description, isFeatured = false, order = 0, isPublished = true } = body;

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return c.json({ error: '제목을 입력해주세요.' }, 400);
    }
    if (!youtubeUrl || typeof youtubeUrl !== 'string' || youtubeUrl.trim().length === 0) {
      return c.json({ error: 'YouTube URL을 입력해주세요.' }, 400);
    }

    // Extract video ID from YouTube URL
    const videoIdMatch = youtubeUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (!videoIdMatch) {
      return c.json({ error: '유효한 YouTube URL을 입력해주세요.' }, 400);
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

    return c.json(video, 201);
  } catch (error) {
    console.error('Failed to create training video:', error);
    return c.json({ error: '비디오 등록에 실패했습니다.' }, 500);
  }
});

// PATCH /api/admin/training-videos
adminTrainingVideos.patch('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const body = await c.req.json();
    const { id, title, youtubeUrl, description, isFeatured, order, isPublished } = body;

    if (!id) {
      return c.json({ error: 'ID가 필요합니다.' }, 400);
    }

    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: '비디오를 찾을 수 없습니다.' }, 404);
    }

    const updateData: Record<string, unknown> = {};
    if (title !== undefined) {
      if (!title || typeof title !== 'string' || title.trim().length === 0) {
        return c.json({ error: '제목을 입력해주세요.' }, 400);
      }
      updateData.title = title.trim();
    }
    if (youtubeUrl !== undefined) {
      if (!youtubeUrl || typeof youtubeUrl !== 'string' || youtubeUrl.trim().length === 0) {
        return c.json({ error: 'YouTube URL을 입력해주세요.' }, 400);
      }
      const videoIdMatch = youtubeUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (!videoIdMatch) {
        return c.json({ error: '유효한 YouTube URL을 입력해주세요.' }, 400);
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

    return c.json(video);
  } catch (error) {
    console.error('Failed to update training video:', error);
    return c.json({ error: '비디오 수정에 실패했습니다.' }, 500);
  }
});

// DELETE /api/admin/training-videos?id=
adminTrainingVideos.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');

    if (!id) {
      return c.json({ error: 'ID가 필요합니다.' }, 400);
    }

    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: '비디오를 찾을 수 없습니다.' }, 404);
    }

    await prisma.trainingVideo.delete({ where: { id } });

    return c.json({ success: true });
  } catch (error) {
    console.error('Failed to delete training video:', error);
    return c.json({ error: '비디오 삭제에 실패했습니다.' }, 500);
  }
});

// PATCH /api/admin/training-videos/:id
adminTrainingVideos.patch('/:id', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.param('id');
    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: '비디오를 찾을 수 없습니다.' }, 404);
    }

    const body = await c.req.json();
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

    return c.json(video);
  } catch (error) {
    console.error('Failed to update training video:', error);
    return c.json({ error: '비디오 수정에 실패했습니다.' }, 500);
  }
});

// DELETE /api/admin/training-videos/:id
adminTrainingVideos.delete('/:id', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.param('id');
    const existing = await prisma.trainingVideo.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: '비디오를 찾을 수 없습니다.' }, 404);
    }

    await prisma.trainingVideo.delete({ where: { id } });

    return c.json({ message: '비디오가 삭제되었습니다.' });
  } catch (error) {
    console.error('Failed to delete training video:', error);
    return c.json({ error: '비디오 삭제에 실패했습니다.' }, 500);
  }
});

export default adminTrainingVideos;

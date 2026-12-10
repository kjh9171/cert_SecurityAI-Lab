import { Hono, type Context } from 'hono';
import type { Prisma } from '@prisma/client';
import { del } from '@vercel/blob';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

const notices = new Hono();

function requireAdmin(c: Context, key: 'message' | 'error' = 'message'): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ [key]: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ [key]: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

// GET /api/notices (public)
notices.get('/', async (c) => {
  try {
    const page = Math.max(1, parseInt(c.req.query('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(c.req.query('pageSize') || '50')));
    const skip = (page - 1) * pageSize;
    const now = new Date();

    const where: Prisma.NoticeWhereInput = {
      isPublished: true,
      deletedAt: null,
      OR: [
        { startDate: null },
        { startDate: { lte: now } },
      ],
      AND: [
        {
          OR: [
            { endDate: null },
            { endDate: { gte: now } },
          ],
        },
      ],
    };

    const [noticeList, totalCount] = await Promise.all([
      prisma.notice.findMany({
        where,
        include: {
          attachments: {
            select: { id: true, fileName: true, fileSize: true, mimeType: true, fileUrl: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: pageSize,
      }),
      prisma.notice.count({ where }),
    ]);

    return c.json({ notices: noticeList, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  } catch (error) {
    console.error('Notices fetch error:', error);
    return c.json(
      { notices: [], error: '공지사항을 불러오는 중 오류가 발생했습니다.' },
      500
    );
  }
});

// POST /api/notices (admin only)
notices.post('/', requireSession, async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const { title, content, type, videoUrl, pinned, startDate, endDate, isPublished } = await c.req.json();
  if (!title || !content) {
    return c.json({ message: '제목과 내용 필요' }, 400);
  }

  const noticeData: Prisma.NoticeUncheckedCreateInput = {
    title,
    content,
    type: type || 'GENERAL',
    pinned: pinned || false,
    createdBy: guard.id,
    isPublished: isPublished !== undefined ? isPublished : true,
  };
  if (type === 'VIDEO' && videoUrl) {
    noticeData.videoUrl = videoUrl;
  }
  if (startDate) noticeData.startDate = new Date(startDate);
  if (endDate) noticeData.endDate = new Date(endDate);

  const notice = await prisma.notice.create({ data: noticeData });

  return c.json({ notice });
});

// GET /api/notices/:id/attachments (public)
notices.get('/:id/attachments', async (c) => {
  try {
    const id = c.req.param('id');
    const attachments = await prisma.noticeAttachment.findMany({
      where: { noticeId: id },
      orderBy: { createdAt: 'desc' },
    });
    return c.json({ attachments });
  } catch (error) {
    console.error('Attachments fetch error:', error);
    return c.json({ attachments: [], error: '첨부파일을 불러오는 중 오류가 발생했습니다.' }, 500);
  }
});

// DELETE /api/notices/:id/attachments?attachmentId=... (admin only)
notices.delete('/:id/attachments', requireSession, async (c) => {
  const guard = requireAdmin(c, 'error');
  if (guard instanceof Response) return guard;

  try {
    const attachmentId = c.req.query('attachmentId');
    if (!attachmentId) {
      return c.json({ error: 'attachmentId가 필요합니다.' }, 400);
    }

    const attachment = await prisma.noticeAttachment.findUnique({
      where: { id: attachmentId },
    });

    if (!attachment) {
      return c.json({ error: '존재하지 않는 첨부파일입니다.' }, 404);
    }

    if (attachment.noticeId !== c.req.param('id')) {
      return c.json({ error: '첨부파일이 해당 공지사항에 속하지 않습니다.' }, 400);
    }

    try {
      await del(attachment.fileUrl);
    } catch {
      // File may already be deleted
    }

    await prisma.noticeAttachment.delete({ where: { id: attachmentId } });

    return c.json({ success: true });
  } catch (error) {
    console.error('Attachment delete error:', error);
    return c.json({ error: '첨부파일 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// DELETE /api/notices/:id (admin only)
notices.delete('/:id', requireSession, async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const id = c.req.param('id');

  // Validate notice exists (prevents deleting non-existent notices)
  const existingNotice = await prisma.notice.findUnique({
    where: { id },
  });

  if (!existingNotice) {
    return c.json({ message: '존재하지 않는 공지사항입니다' }, 404);
  }

  // Soft delete: set isPublished to false and record deletedAt timestamp
  await prisma.notice.update({
    where: { id },
    data: {
      isPublished: false,
      deletedAt: new Date(),
    },
  });

  return c.json({ message: '공지사항이 삭제되었습니다.' });
});

export default notices;

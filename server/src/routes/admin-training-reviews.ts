import { Hono, type Context } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

const adminTrainingReviews = new Hono();

adminTrainingReviews.use('*', requireSession);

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

// GET /api/admin/training-reviews
adminTrainingReviews.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const page = Math.max(1, parseInt(c.req.query('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(c.req.query('pageSize') || '20')));
    const skip = (page - 1) * pageSize;

    const [reviews, totalCount] = await Promise.all([
      prisma.trainingReview.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.trainingReview.count(),
    ]);

    return c.json({
      reviews,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch training reviews:', error);
    return c.json({ error: 'Failed to fetch reviews' }, 500);
  }
});

// DELETE /api/admin/training-reviews?id=
adminTrainingReviews.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');

    if (!id) {
      return c.json({ error: 'ID가 필요합니다.' }, 400);
    }

    const existing = await prisma.trainingReview.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ error: '리뷰를 찾을 수 없습니다.' }, 404);
    }

    await prisma.trainingReview.delete({ where: { id } });

    return c.json({ success: true });
  } catch (error) {
    console.error('Failed to delete training review:', error);
    return c.json({ error: '리뷰 삭제에 실패했습니다.' }, 500);
  }
});

export default adminTrainingReviews;

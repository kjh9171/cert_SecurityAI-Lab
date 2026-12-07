import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { requireSession } from '../middleware/auth';

const user = new Hono();

user.use('*', requireSession);

user.get('/profile', async (c) => {
  const sessionUser = c.get('user');

  try {
    const found = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        role: true,
        company: true,
        phone: true,
        createdAt: true,
        can_initiate_isms_review: true,
        mustChangePassword: true,
        isSecurityOfficer: true,
        emailVerified: true,
      },
    });

    if (!found) return c.json({ message: '사용자를 찾을 수 없습니다.' }, 404);
    return c.json(found);
  } catch (error) {
    console.error('[user/profile] GET error:', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

export default user;

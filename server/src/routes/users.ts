import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { getUsageStats } from '../lib/plan-guard.js';
import { requireSession } from '../middleware/auth.js';

const users = new Hono();

users.use('*', requireSession);

users.get('/me', async (c) => {
  const user = c.get('user');

  try {
    const found = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        plan: true,
        company: true,
        phone: true,
        createdAt: true,
      },
    });

    if (!found) return c.json({ message: '사용자 없음' }, 404);
    return c.json({ user: found });
  } catch (error) {
    console.error('[users/me] GET error:', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

users.get('/me/stats', async (c) => {
  const user = c.get('user');

  try {
    const usage = await getUsageStats(user.id);
    if (!usage) {
      return c.json({ message: '사용자 없음' }, 404);
    }
    return c.json({ usage });
  } catch (error) {
    console.error('[Usage Stats Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

const updateSchema = z.object({
  name: z.string().trim().max(100).optional(),
  company: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(50).optional(),
});

users.patch('/me', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ message: '잘못된 요청입니다.' }, 400);
  }

  const data: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) data[key] = value;
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: { id: true, name: true, email: true, company: true, phone: true },
    });
    return c.json({ user: updated });
  } catch (error) {
    console.error('[users/me] PATCH error:', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

export default users;

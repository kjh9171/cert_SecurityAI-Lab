import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { requireSession } from '../middleware/auth';

const contact = new Hono();

// GET /api/contact/mine
contact.get('/mine', requireSession, async (c) => {
  const user = c.get('user');

  const inquiries = await prisma.inquiry.findMany({
    where: {
      OR: [
        { userId: user.id },
        { guestEmail: user.email },
      ],
    },
    orderBy: { createdAt: 'desc' },
  });

  return c.json({ inquiries });
});

export default contact;

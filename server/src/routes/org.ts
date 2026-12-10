import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';

const org = new Hono();

// GET /api/org/invite/:token (public)
org.get('/invite/:token', async (c) => {
  try {
    const token = c.req.param('token');
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token },
      include: { organization: true },
    });

    if (!invitation) {
      return c.json({ message: '유효하지 않은 초대장입니다.' }, 404);
    }

    if (invitation.status !== 'PENDING') {
      return c.json({ message: '이미 처리된 초대장입니다.' }, 400);
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.organizationInvitation.update({
        where: { token },
        data: { status: 'EXPIRED' },
      });
      return c.json({ message: '만료된 초대장입니다.' }, 400);
    }

    return c.json({
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        organization: {
          id: invitation.organization.id,
          name: invitation.organization.name,
          slug: invitation.organization.slug,
        },
      },
    });
  } catch (error) {
    console.error('[Get Invitation Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/org/invite/:token
org.post('/invite/:token', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const token = c.req.param('token');
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token },
    });

    if (!invitation) {
      return c.json({ message: '유효하지 않은 초대장입니다.' }, 404);
    }

    if (invitation.status !== 'PENDING') {
      return c.json({ message: '이미 처리된 초대장입니다.' }, 400);
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.organizationInvitation.update({
        where: { token },
        data: { status: 'EXPIRED' },
      });
      return c.json({ message: '만료된 초대장입니다.' }, 400);
    }

    if (invitation.email !== user.email) {
      return c.json({ message: '이 초대장은 다른 이메일 주소로 발송되었습니다.' }, 403);
    }

    // Add user as member
    await prisma.organizationMember.create({
      data: {
        organizationId: invitation.organizationId,
        userId: user.id,
        role: invitation.role,
      },
    });

    // Update invitation status
    await prisma.organizationInvitation.update({
      where: { token },
      data: { status: 'ACCEPTED' },
    });

    return c.json({ message: '초대를 수락했습니다.' });
  } catch (error) {
    console.error('[Accept Invitation Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

export default org;

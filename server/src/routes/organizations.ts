import { randomUUID } from 'node:crypto';
import { Hono } from 'hono';
import type { Plan } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { sendMail } from '../lib/mailer.js';
import { requireSession } from '../middleware/auth.js';

const organizations = new Hono();

organizations.use('*', requireSession);

// POST /api/organizations
organizations.post('/', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
    const { name, slug, description } = body;

    if (!name || !slug) {
      return c.json({ message: '조직명과 슬러그는 필수입니다.' }, 400);
    }

    // Check if slug is already taken
    const existingOrg = await prisma.organization.findUnique({ where: { slug } });
    if (existingOrg) {
      return c.json({ message: '이미 사용 중인 슬러그입니다.' }, 409);
    }

    const org = await prisma.organization.create({
      data: {
        name,
        slug,
        description,
        ownerId: user.id,
        plan: user.plan as Plan,
      },
    });

    // Add owner as OWNER member
    await prisma.organizationMember.create({
      data: {
        organizationId: org.id,
        userId: user.id,
        role: 'OWNER',
      },
    });

    return c.json({ organization: org }, 201);
  } catch (error) {
    console.error('[Create Organization Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/organizations
organizations.get('/', async (c) => {
  const user = c.get('user');

  try {
    const orgs = await prisma.organization.findMany({
      where: {
        members: {
          some: { userId: user.id },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        _count: { select: { assets: true, scans: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({ organizations: orgs });
  } catch (error) {
    console.error('[Get Organizations Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/organizations/:id/invitations
organizations.post('/:id/invitations', async (c) => {
  const user = c.get('user');

  try {
    const orgId = c.req.param('id');
    const body = await c.req.json();
    const { email, role = 'MEMBER' } = body;

    if (!email) {
      return c.json({ message: '이메일은 필수입니다.' }, 400);
    }

    // Check if user is member with admin/owner role
    const membership = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: user.id } },
    });

    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      return c.json({ message: '초대 권한이 없습니다.' }, 403);
    }

    // Check if already a member
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const existingMember = await prisma.organizationMember.findUnique({
        where: { organizationId_userId: { organizationId: orgId, userId: existingUser.id } },
      });
      if (existingMember) {
        return c.json({ message: '이미 조직 구성원입니다.' }, 409);
      }
    }

    // Check for existing pending invitation
    const existingInvite = await prisma.organizationInvitation.findFirst({
      where: { organizationId: orgId, email, status: 'PENDING' },
    });
    if (existingInvite) {
      return c.json({ message: '이미 초대장이 발송되었습니다.' }, 409);
    }

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await prisma.organizationInvitation.create({
      data: {
        organizationId: orgId,
        email,
        role,
        token,
        invitedById: user.id,
        expiresAt,
      },
    });

    // Send invitation email
    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    const inviteUrl = `${process.env.CLIENT_URL || 'http://localhost:3001'}/org/invite/${token}`;

    try {
      await sendMail(email, `[${org?.name || 'CERT SecurityAI Lab'}] 조직 초대`, `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #06B6D4;">조직 초대</h2>
          <p>${user.name || '관리자'}님이 ${org?.name || '조직'}에 초대했습니다.</p>
          <p>역할: ${role}</p>
          <p style="margin: 24px 0;">
            <a href="${inviteUrl}" style="background: #06B6D4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
              초대 수락하기
            </a>
          </p>
          <p style="color: #666; font-size: 12px;">이 링크는 7일 후 만료됩니다.</p>
        </div>
      `);
    } catch (mailError) {
      console.warn('Failed to send invitation email:', mailError);
    }

    return c.json({ invitation }, 201);
  } catch (error) {
    console.error('[Create Invitation Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/organizations/:id/invitations
organizations.get('/:id/invitations', async (c) => {
  try {
    const orgId = c.req.param('id');
    const invitations = await prisma.organizationInvitation.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({ invitations });
  } catch (error) {
    console.error('[Get Invitations Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

export default organizations;

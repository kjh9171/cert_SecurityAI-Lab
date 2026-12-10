import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';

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

// POST /api/user/change-password
user.post('/change-password', async (c) => {
  const sessionUser = c.get('user');

  try {
    const { currentPassword, newPassword } = await c.req.json();

    if (!currentPassword || !newPassword) {
      return c.json({ message: '현재 비밀번호와 새 비밀번호가 모두 필요합니다.' }, 400);
    }

    if (newPassword.length < 8) {
      return c.json({ message: '비밀번호는 최소 8자 이상이어야 합니다.' }, 400);
    }

    const found = await prisma.user.findUnique({
      where: { id: sessionUser.id },
    });

    if (!found || !found.password) {
      return c.json({ message: '비밀번호 변경이 불가능한 계정입니다. (소셜 로그인 사용자는 비밀번호를 변경할 수 없습니다.)' }, 400);
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, found.password);
    if (!isCurrentPasswordValid) {
      return c.json({ message: '현재 비밀번호가 일치하지 않습니다.' }, 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updatedUser = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        password: hashedPassword,
        mustChangePassword: false,
      },
    });

    return c.json({
      message: '비밀번호가 성공적으로 변경되었습니다.',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        plan: updatedUser.plan,
      },
    });
  } catch (error) {
    console.error('[Change Password Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

export default user;

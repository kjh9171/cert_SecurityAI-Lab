import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { sendMail } from '../lib/mailer.js';
import { readNextAuthSession } from '../lib/nextauth-bridge.js';
import { SESSION_COOKIE, isPasswordStale, toSessionUser, verifySession } from '../lib/session.js';

const inquiries = new Hono();

/**
 * Source routes allow anonymous access (GET returns an empty list, POST accepts
 * guest inquiries), so a session is optional rather than required here.
 */
const optionalSession = createMiddleware(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const claims = await verifySession(token);
    if (claims) {
      const current = await prisma.user.findUnique({ where: { id: claims.id }, select: { password: true } });
      if (current && !isPasswordStale(claims, current.password)) {
        c.set('user', toSessionUser(claims));
        return next();
      }
    }
  }

  const bridged = await readNextAuthSession(c);
  if (bridged) {
    c.set('user', bridged.user);
  }

  return next();
});

// GET /api/inquiries
inquiries.get('/', optionalSession, async (c) => {
  const user = c.get('user');

  if (!user?.id) {
    return c.json({ inquiries: [] });
  }

  if (user.role === 'ADMIN') {
    const inquiryList = await prisma.inquiry.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return c.json({ inquiries: inquiryList });
  }

  if (user.role === 'MANAGER') {
    // SessionUser does not carry company; read it from the DB as the source
    // session did.
    const manager = await prisma.user.findUnique({
      where: { id: user.id },
      select: { company: true },
    });
    if (manager?.company) {
      const companyUsers = await prisma.user.findMany({
        where: { company: manager.company },
        select: { id: true },
      });
      const inquiryList = await prisma.inquiry.findMany({
        where: { userId: { in: companyUsers.map((u) => u.id) } },
        include: { user: { select: { name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      });
      return c.json({ inquiries: inquiryList });
    }
  }

  const inquiryList = await prisma.inquiry.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });
  return c.json({ inquiries: inquiryList });
});

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// POST /api/inquiries
inquiries.post('/', optionalSession, async (c) => {
  try {
    const user = c.get('user');
    const body = await c.req.json();
    const titleRaw = typeof body.title === 'string' ? body.title.trim() : '';
    const contentRaw = typeof body.content === 'string' ? body.content.trim() : '';
    const nameRaw = typeof body.name === 'string' ? body.name.trim() : '';
    const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!titleRaw || !contentRaw) {
      return c.json({ message: '제목과 내용이 필요합니다.' }, 400);
    }

    const title = titleRaw.slice(0, 200);
    const content = contentRaw.slice(0, 4000);

    const userId: string | null = user?.id || null;
    let guestName: string | null = null;
    let guestEmail: string | null = null;
    const isRegisteredUser = !!userId;

    if (!userId) {
      if (!nameRaw || !emailRaw) {
        return c.json({ message: '로그인이 필요하거나 이름/이메일이 필요합니다.' }, 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
        return c.json({ message: '올바른 이메일 주소를 입력해주세요.' }, 400);
      }
      guestName = nameRaw.slice(0, 80);
      guestEmail = emailRaw.slice(0, 120);
    }

    const inquiryData: Prisma.InquiryUncheckedCreateInput = { title, content };
    if (userId) inquiryData.userId = userId;
    if (guestName) inquiryData.guestName = guestName;
    if (guestEmail) inquiryData.guestEmail = guestEmail;

    const inquiry = await prisma.inquiry.create({ data: inquiryData });

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    let telegramSent = false;

    if (botToken && chatId) {
      try {
        const senderName = escapeHtml(nameRaw || user?.name || '게스트');
        const senderEmail = escapeHtml(emailRaw || user?.email || '이메일없음');
        const userStatus = isRegisteredUser ? '🔵 가입회원' : '⚪ 비회원';
        const text = `📬 신규 문의사항\n\n${userStatus}\n👤 ${senderName} (${senderEmail})\n📝 제목: ${escapeHtml(title)}\n📄 내용: ${escapeHtml(content.substring(0, 500))}`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
        });
        telegramSent = true;

        await prisma.inquiry.update({
          where: { id: inquiry.id },
          data: { telegramSent: true },
        });
      } catch {
        // Telegram 실패 시 무시
      }
    }

    const recipientEmail = guestEmail || user?.email || null;
    if (recipientEmail) {
      try {
        const displayName = escapeHtml(nameRaw || user?.name || '고객');
        await sendMail(
          recipientEmail,
          '[CERT SecurityAI Lab] 문의가 접수되었습니다.',
          `
            <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
              <h2 style="color: #00D4FF;">문의 접수 확인</h2>
              <p>안녕하세요, <strong>${displayName}</strong>님.</p>
              <p>문의해 주셔서 감사합니다. 다음 내용으로 접수되었습니다.</p>
              <table style="border-collapse: collapse; margin: 20px 0; width: 100%;">
                <tr><td style="padding: 8px; border: 1px solid #333; color: #999; width: 80px;">제목</td>
                    <td style="padding: 8px; border: 1px solid #333;">${escapeHtml(title)}</td></tr>
                <tr><td style="padding: 8px; border: 1px solid #333; color: #999;">내용</td>
                    <td style="padding: 8px; border: 1px solid #333; white-space: pre-wrap;">${escapeHtml(content.substring(0, 1000))}</td></tr>
              </table>
              <p style="color: #666; font-size: 13px;">빠른 시일 내에 답변드리겠습니다.</p>
              <hr style="border: none; border-top: 1px solid #222; margin: 20px 0;" />
              <p style="color: #555; font-size: 12px;">CERT SecurityAI Lab | KISA 기반 AI 보안 자동 진단 플랫폼</p>
            </div>
          `
        );
      } catch {
        // 이메일 발송 실패는 무시 (주요 로직에 영향 없음)
      }
    }

    return c.json({
      inquiry,
      telegramSent,
      isRegisteredUser,
      message: isRegisteredUser ? undefined : '비회원 문의가 정상 접수되었습니다.',
    });
  } catch (error) {
    console.error('[Inquiries POST Error]', error);
    return c.json({ message: '문의 접수 중 오류가 발생했습니다.' }, 500);
  }
});

// PATCH /api/inquiries (admin only)
inquiries.patch('/', optionalSession, async (c) => {
  const user = c.get('user');
  if (!user?.id || user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한 필요' }, 403);
  }

  const { id, answer, status } = await c.req.json();
  if (!id) return c.json({ message: 'ID 필요' }, 400);

  const inquiry = await prisma.inquiry.update({
    where: { id },
    data: {
      answer: answer || undefined,
      status: status || undefined,
      answeredBy: answer ? user.id : undefined,
      answeredAt: answer ? new Date() : undefined,
    },
  });

  return c.json({ inquiry });
});

export default inquiries;

import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import { contactRateLimiter } from '../lib/rate-limit.js';
import {
  CONTACT_LIMITS,
  normalizeContactInput,
  validateContact,
} from '../lib/contact-schema.js';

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

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

// POST /api/contact
contact.post('/', contactRateLimiter, async (c) => {
  let payload: unknown;
  try {
    payload = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 요청 형식입니다.' }, 400);
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return c.json({ message: '잘못된 요청 형식입니다.' }, 400);
  }

  const record = payload as Record<string, unknown>;
  const input = normalizeContactInput({
    company: readString(record, 'company'),
    name: readString(record, 'name'),
    email: readString(record, 'email'),
    message: readString(record, 'message'),
    consent: record.consent === true,
    website: readString(record, 'website'),
  });

  // Honeypot: answer as if everything worked, but drop the submission.
  if (input.website) {
    return c.json({ ok: true }, 201);
  }

  const errors = validateContact(input);
  if (Object.keys(errors).length > 0) {
    return c.json(
      { message: '입력값을 확인해주세요.', errors },
      400
    );
  }

  try {
    await prisma.inquiry.create({
      data: {
        title: `[제휴 문의] ${input.company}`.slice(0, 200),
        content: [
          `회사명: ${input.company}`,
          `담당자: ${input.name}`,
          `이메일: ${input.email}`,
          '',
          input.message.slice(0, CONTACT_LIMITS.message),
        ].join('\n'),
        guestName: input.name,
        guestEmail: input.email,
      },
    });

    return c.json({ ok: true }, 201);
  } catch (error) {
    // Never log the submitted contact details.
    console.error('[Contact POST] failed to persist inquiry', error instanceof Error ? error.name : 'unknown');
    return c.json(
      { message: '문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      500
    );
  }
});

export default contact;

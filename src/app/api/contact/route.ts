import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createRateLimiter } from '@/lib/rate-limit';
import {
  CONTACT_LIMITS,
  normalizeContactInput,
  validateContact,
} from '@/lib/contact-schema';

export const runtime = 'nodejs';

/**
 * 5 submissions per 10 minutes per IP. Best effort on purpose: Redis is used
 * when configured, otherwise the in-memory fallback in lib/rate-limit applies.
 */
const contactRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  message: '문의 요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
});

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

export async function POST(req: NextRequest) {
  const limited = await contactRateLimiter(req);
  if (limited) return limited;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ message: '잘못된 요청 형식입니다.' }, { status: 400 });
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ message: '잘못된 요청 형식입니다.' }, { status: 400 });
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
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const errors = validateContact(input);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: '입력값을 확인해주세요.', errors },
      { status: 400 }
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

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    // Never log the submitted contact details.
    console.error('[Contact POST] failed to persist inquiry', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json(
      { message: '문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 500 }
    );
  }
}

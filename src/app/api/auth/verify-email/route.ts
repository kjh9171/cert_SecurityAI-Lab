import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';

/**
 * GET /api/auth/verify-email?token=...&email=...
 * 가입 확인 이메일의 인증 링크 처리 → 인증 완료 후 /auth/login 으로 리다이렉트.
 */
export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const token = searchParams.get('token');
  const email = searchParams.get('email')?.trim().toLowerCase();

  const fail = (reason: string) =>
    NextResponse.redirect(`${origin}/auth/verify-email?error=${reason}`);

  if (!token || !email) {
    return fail('invalid');
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const identifier = `verify:${email}`;

  const record = await prisma.verificationToken.findUnique({
    where: { token: hashedToken },
  });

  if (!record || record.identifier !== identifier) {
    return fail('invalid');
  }

  if (record.expires < new Date()) {
    await prisma.verificationToken.delete({ where: { token: hashedToken } }).catch(() => {});
    return fail('expired');
  }

  await prisma.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });
  await prisma.verificationToken.delete({ where: { token: hashedToken } }).catch(() => {});

  return NextResponse.redirect(`${origin}/auth/login?verified=1`);
}

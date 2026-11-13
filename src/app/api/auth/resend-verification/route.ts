import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendVerificationEmail, smtpConfigured } from '@/lib/email-verification';

/**
 * POST /api/auth/resend-verification
 * 미인증 사용자를 위한 인증 메일 재발송.
 * 계정 존재 여부를 노출하지 않기 위해 항상 동일한 응답을 반환한다.
 */
export async function POST(req: Request) {
  const GENERIC_RESPONSE = { message: '해당 이메일이 미인증 상태라면 인증 메일이 발송됩니다.' };

  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ message: '이메일을 입력해주세요.' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    if (!smtpConfigured()) {
      console.warn('[Resend Verification] SMTP 미설정 — 발송 불가');
      return NextResponse.json(GENERIC_RESPONSE);
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, emailVerified: true },
    });

    // 계정이 없거나 이미 인증됨 → 재발송하지 않지만 응답은 동일하게 (enumeration 방지)
    if (user && !user.emailVerified) {
      try {
        await sendVerificationEmail(normalizedEmail, user.name);
      } catch (mailError) {
        console.error('[Resend Verification] Mail error:', mailError);
      }
    }

    return NextResponse.json(GENERIC_RESPONSE);
  } catch (error) {
    console.error('[Resend Verification Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

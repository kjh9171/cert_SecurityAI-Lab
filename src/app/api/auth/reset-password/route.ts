import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ message: '이메일을 입력해주세요.' }, { status: 400 });
    }

    // Always return success (security best practice - don't reveal if email exists)
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json({ message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.' });
    }

    // Generate reset token
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store token using VerificationToken model
    await prisma.verificationToken.create({
      data: {
        identifier: `reset:${email}`,
        token,
        expires,
      },
    });

    // Build reset URL
    const clientUrl = process.env.CLIENT_URL || process.env.NEXTAUTH_URL || 'http://localhost:3001';
    const resetUrl = `${clientUrl}/auth/update-password?token=${token}`;

    // Try to send email
    try {
      const { sendMail } = await import('@/lib/mailer');
      await sendMail(
        email,
        '[CERT SecuAudit] 비밀번호 재설정 안내',
        `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #06B6D4;">비밀번호 재설정</h2>
          <p>안녕하세요, ${user.name || '고객'}님.</p>
          <p>비밀번호 재설정을 요청하셨습니다. 아래 링크를 클릭하여 새 비밀번호를 설정해주세요.</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background: #06B6D4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              비밀번호 재설정하기
            </a>
          </p>
          <p style="color: #94A3B8; font-size: 12px;">이 링크는 1시간 후 만료됩니다.</p>
          <p style="color: #94A3B8; font-size: 12px;">비밀번호 재설정을 요청하지 않으셨다면 이 이메일을 무시해주세요.</p>
        </div>
        `
      );
    } catch (mailError) {
      console.error('[Reset Password] Mail send failed (dev mode):', mailError);
      // In development, return the token for testing
      if (process.env.NODE_ENV === 'development') {
        return NextResponse.json({
          message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.',
          devToken: token,
          devUrl: resetUrl,
        });
      }
    }

    return NextResponse.json({ message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.' });
  } catch (error) {
    console.error('[Reset Password Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

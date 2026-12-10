import crypto from 'crypto';
import { prisma } from './prisma.js';
import { sendMail } from './mailer.js';

export function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** 이메일 인증 토큰 생성 → DB 저장(SHA-256 해시) → 인증 메일 발송 (유효기간 24시간) */
export async function sendVerificationEmail(email: string, name: string | null): Promise<void> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  // 기존 미사용 토큰 정리 후 새로 발급
  await prisma.verificationToken.deleteMany({ where: { identifier: `verify:${email}` } });
  await prisma.verificationToken.create({
    data: { identifier: `verify:${email}`, token: hashedToken, expires },
  });

  const baseUrl = process.env.CLIENT_URL || process.env.NEXTAUTH_URL || 'http://localhost:3001';
  const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${rawToken}&email=${encodeURIComponent(email)}`;

  await sendMail(
    email,
    '[CERT SecurityAI Lab] 이메일 인증 안내',
    `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #06B6D4;">이메일 인증</h2>
      <p>${name ? `${name}님, ` : ''}CERT SecurityAI Lab 회원가입을 환영합니다!</p>
      <p>아래 버튼을 클릭하여 이메일 인증을 완료하시면 바로 서비스를 이용하실 수 있습니다. (24시간 내 유효)</p>
      <p style="margin: 24px 0;">
        <a href="${verifyUrl}"
           style="background: #06B6D4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
          이메일 인증하기
        </a>
      </p>
      <p style="color: #666; font-size: 12px;">본인이 가입하지 않으셨다면 이 메일을 무시하세요.</p>
    </div>
    `,
  );
}

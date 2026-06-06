import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ message: '이메일을 입력해주세요.' }, { status: 400 });
    }

    // In development mode, just acknowledge
    console.log('[Resend Verification] Email:', email);

    try {
      const { sendMail } = await import('@/lib/mailer');
      await sendMail(
        email,
        '[CERT SecurityAI Lab] 이메일 인증 안내',
        `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #06B6D4;">이메일 인증</h2>
          <p>CERT SecurityAI Lab 회원가입을 환영합니다!</p>
          <p>아래 링크를 클릭하여 이메일 인증을 완료해주세요.</p>
          <p style="margin: 24px 0;">
            <a href="${process.env.CLIENT_URL || 'http://localhost:3001'}/auth/login" 
               style="background: #06B6D4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              이메일 인증하고 로그인하기
            </a>
          </p>
        </div>
        `
      );
    } catch (mailError) {
      console.error('[Resend Verification] Mail error (dev mode):', mailError);
    }

    return NextResponse.json({ message: '인증 이메일이 발송되었습니다.' });
  } catch (error) {
    console.error('[Resend Verification Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

// ============================================================
// 이메일 인증 확인 API
// GET  /api/auth/verify?token=xxx - 이메일 인증 완료
// POST /api/auth/resend-verify   - 인증 이메일 재발송
// ============================================================

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/auth/verify - 이메일 인증 확인
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: '인증 토큰이 필요합니다.' }, { status: 400 });
    }

    // 토큰 유효성 검증
    const verificationToken = await prisma.verificationToken.findFirst({
      where: {
        token,
        expires: { gte: new Date() },
      },
    });

    if (!verificationToken) {
      return NextResponse.json(
        { error: '유효하지 않거나 만료된 인증 토큰입니다.' },
        { status: 400 }
      );
    }

    // 사용자 활성화
    const identifier = verificationToken.identifier;
    const userId = identifier.replace('register-', '');

    await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'ACTIVE',
        emailVerified: new Date(),
      },
    });

    // 사용된 토큰 삭제
    await prisma.verificationToken.delete({
      where: {
        identifier_token: {
          identifier: `register-${userId}`,
          token: verificationToken.token,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: '이메일 인증이 완료되었습니다.',
    });
  } catch (error) {
    console.error('Email verification error:', error);
    return NextResponse.json(
      { error: '이메일 인증 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/auth/resend-verify - 인증 이메일 재발송
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: '이메일이 필요합니다.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json({ error: '해당 이메일의 계정을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (user.status !== 'PENDING_VERIFICATION') {
      return NextResponse.json({ error: '이미 인증된 계정입니다.' }, { status: 400 });
    }

    // 새 인증 토큰 생성
    const crypto = await import('crypto');
    const verificationToken = crypto.randomBytes(32).toString('hex');

    await prisma.verificationToken.upsert({
      where: {
        identifier_token: {
          identifier: `register-${user.id}`,
          token: verificationToken,
        },
      },
      update: {
        token: verificationToken,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      create: {
        identifier: `register-${user.id}`,
        token: verificationToken,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    // 이메일 발송 (Resend)
    try {
      const { Resend } = await import('resend');
      const resend = new Resend(process.env.RESEND_API_KEY);

      const verificationLink = `${process.env.NEXT_PUBLIC_APP_URL}/auth/verify?token=${verificationToken}`;

      await resend.emails.send({
        from: 'CERTLAB AI Inc. <noreply@certlab.ai>',
        to: [email],
        subject: 'CERTLAB AI Inc. - 이메일 인증 확인',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1>이메일 인증 확인 📧</h1>
            <p>아래 버튼을 클릭하여 이메일 인증을 완료해주세요:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationLink}"
                 style="background-color: #0F3460; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
                이메일 인증하기
              </a>
            </div>
            <p>또는 아래 링크를 브라우저에서 열어주세요:</p>
            <p style="word-break: break-all;">${verificationLink}</p>
          </div>
        `,
        text: `이메일 인증 링크: ${verificationLink}`,
      });
    } catch (emailError) {
      console.error('Resend 이메일 발송 실패:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: '인증 이메일이 재발송되었습니다.',
    });
  } catch (error) {
    console.error('Resend verification email error:', error);
    return NextResponse.json(
      { error: '인증 이메일 재발송 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
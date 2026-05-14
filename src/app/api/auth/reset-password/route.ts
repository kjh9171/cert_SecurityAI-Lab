// ============================================================
// 비밀번호 재설정 API
// POST /api/auth/forgot-password - 재설정 이메일 발송
// POST /api/auth/reset-password  - 비밀번호 재설정 확인
// ============================================================

import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

/**
 * 비밀번호 재설정 이메일 발송
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: '이메일이 필요합니다.' }, { status: 400 });
    }

    // 사용자 존재 확인 (보안상 이메일 존재 여부 공개하지 않음)
    const user = await prisma.user.findUnique({ where: { email } });

    // 항상 성공 응답 (이메일 존재 여부 노출 방지)
    const response = {
      success: true,
      message: '해당 이메일로 비밀번호 재설정 안내가 발송되었습니다.',
    };

    if (!user) {
      return NextResponse.json(response);
    }

    // 재설정 토큰 생성
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24시간

    // 기존 토큰 삭제 후 새 토큰 저장
    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        expires: resetExpires,
      },
    });

    // 이메일 발송 (Resend)
    try {
      const { Resend } = await import('resend');
      const resend = new Resend(process.env.RESEND_API_KEY);

      const resetLink = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${resetToken}`;

      await resend.emails.send({
        from: 'CERTLAB AI Inc. <noreply@certlab.ai>',
        to: [email],
        subject: 'CERTLAB AI Inc. - 비밀번호 재설정',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1>비밀번호 재설정 🔄</h1>
            <p>비밀번호 재설정을 요청하셨습니다.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}"
                 style="background-color: #EF4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
                비밀번호 재설정하기
              </a>
            </div>
            <p>또는 아래 링크를 브라우저에서 열어주세요:</p>
            <p style="word-break: break-all;">${resetLink}</p>
            <hr />
            <p style="color: #6B7280; font-size: 14px;">
              ⚠️ 이 링크는 24시간 후에만 사용이 가능합니다.<br/>
              본인이 비밀번호 재설정을 요청하지 않았다면 무시하셔도 됩니다.
            </p>
          </div>
        `,
        text: `비밀번호 재설정 링크: ${resetLink}`,
      });
    } catch (emailError) {
      console.error('비밀번호 재설정 이메일 발송 실패:', emailError);
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: '비밀번호 재설정 요청 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 비밀번호 재설정 확인
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { token, password } = body;

    if (!token || !password) {
      return NextResponse.json(
        { error: '토큰과 새 비밀번호는 필수입니다.' },
        { status: 400 }
      );
    }

    // 비밀번호 유효성 검증
    if (password.length < 8) {
      return NextResponse.json(
        { error: '비밀번호는 최소 8자 이상이어야 합니다.' },
        { status: 400 }
      );
    }

    // 토큰 유효성 검증
    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        token,
        expires: { gte: new Date() },
        usedAt: null,
      },
      include: { user: true },
    });

    if (!resetToken) {
      return NextResponse.json(
        { error: '유효하지 않거나 만료된 토큰입니다.' },
        { status: 400 }
      );
    }

    // 새 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(password, 12);

    // 비밀번호 업데이트
    await prisma.user.update({
      where: { id: resetToken.userId },
      data: { hashedPassword },
    });

    // 토큰 사용 처리
    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    });

    // 사용자 로그아웃 (모든 세션 무효화)
    await prisma.session.deleteMany({
      where: { userId: resetToken.userId },
    });

    return NextResponse.json({
      success: true,
      message: '비밀번호가 성공적으로 재설정되었습니다.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { error: '비밀번호 재설정 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
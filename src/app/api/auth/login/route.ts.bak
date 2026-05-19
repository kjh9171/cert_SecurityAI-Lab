import { NextRequest, NextResponse } from 'next/server';
import { signIn } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// 로그인 API (Middleware 에서 Rate Limiting 처리)
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: '이메일과 비밀번호를 입력해주세요.' },
        { status: 400 }
      );
    }

    // 로그인 시도
    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      return NextResponse.json(
        { error: '이메일 또는 비밀번호가 일치하지 않습니다.' },
        { status: 401 }
      );
    }

    // 성공 시 로그인 횟수 증가
    await prisma.user.update({
      where: { email },
      data: { loginCount: { increment: 1 } },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('로그인 오류:', error);
    return NextResponse.json(
      { error: '로그인 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

import { prisma } from '@/lib/prisma';

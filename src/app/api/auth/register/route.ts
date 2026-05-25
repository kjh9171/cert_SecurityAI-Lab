import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, password } = body;

    // 필수 필드 검증
    if (!name || !email || !password) {
      return NextResponse.json({ message: '모든 필드를 입력해주세요.' }, { status: 400 });
    }

    // 비밀번호 최소 길이 검증
    if (password.length < 8) {
      return NextResponse.json({ message: '비밀번호는 최소 8 자 이상이어야 합니다.' }, { status: 400 });
    }

    // 이메일 중복 확인
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ message: '이미 사용 중인 이메일입니다.' }, { status: 409 });
    }

    // 비밀번호 해시화 후 유저 생성
    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
       data: { name, email, password: hashedPassword, role: 'USER', planType: 'FREE' },
    });

    return NextResponse.json(
      { message: '회원가입이 완료되었습니다.', requiresLogin: true, userId: (await prisma.user.count()) - 1 },
      { status: 201 },
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { message: process.env.NODE_ENV === 'development' ? '서버 오류: ' + String(error) : '서버 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sendTelegramAlert } from '@/lib/telegram';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, companyName, email, password } = body;

    // 필수 필드 검증 (이름 / 회사명 중 최소 1개)
    if (!email || !password) {
      return NextResponse.json({ message: '이메일과 비밀번호를 입력해주세요.' }, { status: 400 });
    }
    if (!name && !companyName) {
      return NextResponse.json({ message: '이름 또는 회사명을 입력해주세요.' }, { status: 400 });
    }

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
    const user = await prisma.user.create({
       data: {
         name: name?.trim() || null,
         company: companyName?.trim() || null,
         email,
          password: hashedPassword,
          role: 'USER',
          plan: 'FREE',
          emailVerified: new Date(),
       },
    });

    sendTelegramAlert(
      `🎉 <b>신규 회원가입</b>\n\n👤 이름: ${name || '-'}\n🏢 회사명: ${companyName || '-'}\n📧 이메일: ${email}\n🆔 ID: ${user.id}\n\n⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`
    ).catch(() => {});

    return NextResponse.json(
      { message: '회원가입이 완료되었습니다.', requiresLogin: true, userId: user.id },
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

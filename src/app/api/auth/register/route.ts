import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sendTelegramAlert } from '@/lib/telegram';
import { sendVerificationEmail, smtpConfigured } from '@/lib/email-verification';

/** 비밀번호 복잡도: 8자 이상 + 영문자 + 숫자 포함 */
function isPasswordAcceptable(password: string): boolean {
  if (password.length < 8) return false;
  return /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
}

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

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ message: '올바른 이메일 주소를 입력해주세요.' }, { status: 400 });
    }

    if (!isPasswordAcceptable(password)) {
      return NextResponse.json(
        { message: '비밀번호는 최소 8자 이상이며, 영문자와 숫자를 모두 포함해야 합니다.' },
        { status: 400 },
      );
    }

    // 이메일 중복 확인
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return NextResponse.json({ message: '이미 사용 중인 이메일입니다.' }, { status: 409 });
    }

    const smtp = smtpConfigured();

    // 비밀번호 해시화 후 유저 생성 — SMTP 미설정 환경에서는 검증 메일을 보낼 수 없으므로 즉시 인증 처리한다.
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
       data: {
         name: name?.trim() || null,
         company: companyName?.trim() || null,
         email: normalizedEmail,
          password: hashedPassword,
          role: 'USER',
          plan: 'FREE',
          emailVerified: smtp ? null : new Date(),
       },
    });

    let requiresEmailVerification = false;
    if (smtp) {
      try {
        await sendVerificationEmail(normalizedEmail, user.name);
        requiresEmailVerification = true;
      } catch (mailError) {
        // 이메일 발송 실패 시 계정이 잠기지 않도록 인증 처리하고 로그를 남긴다.
        console.error('[Register] 인증 메일 발송 실패 — 즉시 인증으로 전환:', mailError);
        await prisma.user.update({ where: { id: user.id }, data: { emailVerified: new Date() } });
      }
    } else {
      console.warn('[Register] SMTP 미설정 — 이메일 검증 없이 가입을 허용합니다. 프로덕션에서는 SMTP를 설정하세요.');
    }

    sendTelegramAlert(
      `🎉 <b>신규 회원가입</b>\n\n👤 이름: ${name || '-'}\n🏢 회사명: ${companyName || '-'}\n📧 이메일: ${normalizedEmail}\n🆔 ID: ${user.id}\n\n⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`
    ).catch(() => {});

    return NextResponse.json(
      {
        message: requiresEmailVerification
          ? '회원가입이 완료되었습니다. 이메일로 발송된 인증 링크를 확인해주세요.'
          : '회원가입이 완료되었습니다.',
        requiresLogin: true,
        requiresEmailVerification,
        userId: user.id,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { message: '서버 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}

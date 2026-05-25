import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; 
import { PasswordResetService, TokenException } from '@/services/PasswordResetService';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ message: '이메일을 입력해주세요.' }, { status: 400 });
    }

    // Find user by email to get the user ID
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ message: '해당 계정이 존재하지 않거나 이메일 주소가 잘못되었습니다.' }, { status: 404 });
    }

    // Initialize the service with Prisma client
    const resetService = new PasswordResetService(prisma);
    
    // Generate token and store it
    await resetService.generateAndStoreToken(user.id);

    // Success response remains secure: only confirm delivery via email.
    return NextResponse.json({ message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.' });
  } catch (error) {
    console.error('[Reset Password Error]', error);
    let errorMessage = '서버 오류가 발생했습니다.';

    if (error instanceof TokenException) {
        errorMessage = error.message; 
    } else if (error instanceof Error && error.message.includes('User with ID')) {
        errorMessage = '해당 계정이 존재하지 않거나 이메일 주소가 잘못되었습니다.';
    }

    return NextResponse.json({ message: errorMessage }, { status: 400 });
  }
}

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { PasswordResetService } from '@/services/PasswordResetService';

export async function POST(req: Request) {
  try {
    const { token, newPassword } = await req.json();

    if (!token || !newPassword) {
      return NextResponse.json({ message: '토큰과 새 비밀번호가 필요합니다.' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ message: '비밀번호는 최소 8자 이상이어야 합니다.' }, { status: 400 });
    }

    const resetService = new PasswordResetService(prisma);
    const validation = await resetService.validateToken(token);

    if (!validation.valid || !validation.email) {
      return NextResponse.json({ message: '유효하지 않거나 만료된 토큰입니다.' }, { status: 400 });
    }

    // Update password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email: validation.email },
      data: { password: hashedPassword },
    });

    // Consume token
    await resetService.consumeToken(token);

    return NextResponse.json({ message: '비밀번호가 성공적으로 변경되었습니다.' });
  } catch (error) {
    console.error('[Update Password Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

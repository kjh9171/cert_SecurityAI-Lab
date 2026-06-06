import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ message: '현재 비밀번호와 새 비밀번호가 모두 필요합니다.' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ message: '비밀번호는 최소 8자 이상이어야 합니다.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || !user.password) {
      return NextResponse.json({ message: '비밀번호 변경이 불가능한 계정입니다. (소셜 로그인 사용자는 비밀번호를 변경할 수 없습니다.)' }, { status: 400 });
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return NextResponse.json({ message: '현재 비밀번호가 일치하지 않습니다.' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: { 
        password: hashedPassword,
        mustChangePassword: false 
      },
    });

    return NextResponse.json({ 
      message: '비밀번호가 성공적으로 변경되었습니다.',
      user: { 
        id: updatedUser.id, 
        email: updatedUser.email, 
        name: updatedUser.name,
        role: updatedUser.role,
        plan: updatedUser.plan
      }
    });
  } catch (error) {
    console.error('[Change Password Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
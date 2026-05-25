import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const { newPassword } = await req.json();

    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json({ message: '비밀번호는 최소 8자 이상이어야 합니다.' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { 
        password: hashedPassword,
        mustChangePassword: false 
      },
    });

     return NextResponse.json({ 
       message: '비밀번호가 성공적으로 변경되었습니다.',
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name,
          role: user.role,
          plan: user.plan
        }
     });
  } catch (error) {
    console.error('[Change Password Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
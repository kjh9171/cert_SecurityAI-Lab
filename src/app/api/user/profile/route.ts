import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        role: true,
        company: true,
        phone: true,
        createdAt: true,
        can_initiate_isms_review: true,
        mustChangePassword: true,
        isSecurityOfficer: true,
        emailVerified: true,
      },
    });
    if (!user) return NextResponse.json({ message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    return NextResponse.json(user);
  } catch (e) {
    console.error('Profile fetch error:', e);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

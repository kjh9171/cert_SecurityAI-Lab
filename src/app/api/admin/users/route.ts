import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    // 실제 회원만 조회 (문의용 더미 사용자 제외)
    // hashedPassword가 있는 사용자 = 회원가입 완료
    const users = await prisma.user.findMany({
      where: {
        hashedPassword: { not: null },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        planType: true,
        isActive: true,
        loginCount: true,
        diagnosisCount: true,
        maxDiagnosisCount: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    const usersWithPermissions = await Promise.all(
      users.map(async (user) => {
        const permissions = await getUserPermissions(user.id);
        return {
          ...user,
          createdAt: user.createdAt.toISOString(),
          lastLoginAt: user.lastLoginAt?.toISOString() || null,
          permissions,
        };
      })
    );

    return NextResponse.json(usersWithPermissions);
  } catch (error) {
    console.error('Failed to fetch users:', error);
    return NextResponse.json({ error: '사용자 조회 실패' }, { status: 500 });
  }
}

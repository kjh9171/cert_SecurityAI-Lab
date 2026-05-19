import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const reports = await prisma.auditReport.findMany({
      where: { userId: params.id },
      select: {
        id: true,
        title: true,
        status: true,
        score: true,
        riskLevel: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(reports);
  } catch (error) {
    console.error('Failed to fetch user diagnoses:', error);
    return NextResponse.json({ error: '진단 이력 조회 실패' }, { status: 500 });
  }
}
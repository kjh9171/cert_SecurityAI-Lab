import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function checkAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') return null;
  return { session, user };
}

// GET: 사용자별 진단 내역 조회
export async function GET(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      // 모든 사용자의 진단 내역 조회
      const users = await prisma.user.findMany({
        where: { reports: { some: {} } },
        include: {
          reports: {
            orderBy: { createdAt: 'desc' },
            take: 50,
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(users);
    }

    // 특정 사용자의 진단 내역 조회
    const reports = await prisma.auditReport.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json(reports);
  } catch (error) {
    console.error('진단 내역 조회 오류:', error);
    return NextResponse.json(
      { error: '진단 내역 조회 실패' },
      { status: 500 }
    );
  }
}

// DELETE: 진단 보고서 삭제
export async function DELETE(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '보고서 ID 가 필요합니다' }, { status: 400 });
    }

    await prisma.auditReport.delete({ where: { id } });

    // 해당 사용자의 진단 횟수 감소
    const user = await prisma.user.findUnique({ where: { id } });
    if (user) {
      await prisma.user.update({
        where: { id },
        data: { diagnosisCount: Math.max(0, user.diagnosisCount - 1) },
      });
    }

    return NextResponse.json({ success: true, message: '보고서가 삭제되었습니다' });
  } catch (error) {
    console.error('보고서 삭제 오류:', error);
    return NextResponse.json({ error: '보고서 삭제 실패' }, { status: 500 });
  }
}

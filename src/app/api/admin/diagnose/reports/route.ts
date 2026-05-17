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

// GET: 모든 사용자의 진단 내역 조회
export async function GET(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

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
  } catch (error) {
    console.error('진단 내역 조회 오류:', error);
    return NextResponse.json(
      { error: '진단 내역 조회 실패' },
      { status: 500 }
    );
  }
}

// GET: 보고서 상세 결과 조회 (전체 보기)
export async function GETDetails(request: Request) {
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

    const report = await prisma.auditReport.findUnique({
      where: { id },
      include: {
        uploads: true,
      },
    });

    if (!report) {
      return NextResponse.json({ error: '보고서를 찾을 수 없습니다' }, { status: 404 });
    }

    return NextResponse.json(report);
  } catch (error) {
    console.error('보고서 상세 조회 오류:', error);
    return NextResponse.json(
      { error: '보고서 상세 조회 실패' },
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

    // 해당 사용자의 진단 횟수 감소 (로그인한 사용자 기준)
    await prisma.user.update({
      where: { id: admin.session.user.id },
      data: { diagnosisCount: Math.max(0, (admin.session.user.diagnosisCount || 0) - 1) },
    });

    return NextResponse.json({ success: true, message: '보고서가 삭제되었습니다' });
  } catch (error) {
    console.error('보고서 삭제 오류:', error);
    return NextResponse.json({ error: '보고서 삭제 실패' }, { status: 500 });
  }
}

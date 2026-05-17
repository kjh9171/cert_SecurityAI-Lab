import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: 모든 사용자의 진단 내역 조회
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    // 관리자 확인
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      where: {
        reports: {
          some: {}
        }
      },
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

// GET: 진단 보고서 상세 결과 조회 (전체 보기)
export async function GETDetails(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    // 관리자 확인
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const reportId = searchParams.get('id');

    if (!reportId) {
      return NextResponse.json({ error: '보고서 ID 가 필요합니다' }, { status: 400 });
    }

    const report = await prisma.auditReport.findUnique({
      where: { id: reportId },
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

// PUT: 진단 횟수 조정
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    // 관리자 확인
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, action, maxDiagnosisCount } = body;

    if (!userId) {
      return NextResponse.json({ error: '사용자 ID 가 필요합니다' }, { status: 400 });
    }

    if (action === 'set_max') {
      await prisma.user.update({
        where: { id: userId },
        data: { maxDiagnosisCount },
      });
    } else if (action === 'increment') {
      await prisma.user.update({
        where: { id: userId },
        data: { diagnosisCount: Math.min(session.user.maxDiagnosisCount || 1, (session.user.diagnosisCount || 0) + 1) },
      });
    } else if (action === 'decrement') {
      await prisma.user.update({
        where: { id: userId },
        data: { diagnosisCount: Math.max(0, (session.user.diagnosisCount || 0) - 1) },
      });
    } else if (action === 'reset') {
      await prisma.user.update({
        where: { id: userId },
        data: { diagnosisCount: 0, diagnosisResetAt: new Date() },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('진단 횟수 조정 오류:', error);
    return NextResponse.json(
      { error: '진단 횟수 조정 실패' },
      { status: 500 }
    );
  }
}

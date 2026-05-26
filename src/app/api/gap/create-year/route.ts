import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { logActivity } from '@/lib/activity';
import { meetsPlan } from '@/lib/plan-guard';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  try {
    const { year } = await req.json();
    const targetYear = year || new Date().getFullYear();

    // Validate year is not in the past
    const currentYear = new Date().getFullYear();
    if (targetYear < currentYear - 1) {
      return NextResponse.json({
        message: '올해보다 2년 이상 과거 연도는 생성할 수 없습니다.',
      }, { status: 400 });
    }

    // Check if year already has data
    const existingCount = await prisma.gapAnalysis.count({
      where: { userId: session.user.id, year: targetYear },
    });

    if (existingCount > 0) {
      return NextResponse.json({
        message: `${targetYear}년도 데이터가 이미 존재합니다. (${existingCount}개 항목)`,
      }, { status: 409 });
    }

    // Get all control items
    const controls = await prisma.iSMSControl.findMany({
      select: { id: true },
    });

    if (controls.length === 0) {
      return NextResponse.json({
        message: '등록된 통제항목이 없습니다. 관리자가 통제항목을 먼저 등록해주세요.',
      }, { status: 400 });
    }

    // Bulk create empty gap analysis records for all controls
    const records = controls.map((control) => ({
      userId: session.user.id,
      complianceItemId: control.id,
      year: targetYear,
      status: 'NA', // Default: not applicable (unassessed)
      score: 0,
    }));

    await prisma.gapAnalysis.createMany({
      data: records,
    });

    await logActivity({
      userId: session.user.id,
      type: 'GAP_UPDATE',
      action: '갭분석 연도 생성',
      target: `${targetYear}년 (${records.length}개 항목)`,
    });

    return NextResponse.json({
      message: `${targetYear}년도가 생성되었습니다. (${records.length}개 통제항목)`,
      count: records.length,
      year: targetYear,
    }, { status: 201 });
  } catch (error) {
    console.error('[Gap Create Year Error]', error);
    return NextResponse.json({
      message: '연도 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

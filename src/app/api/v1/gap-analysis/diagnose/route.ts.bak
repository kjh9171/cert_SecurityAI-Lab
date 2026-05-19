import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { executeGapAnalysis } from '@/lib/ismsp/engine-core';

/**
 * POST /api/v1/gap-analysis/diagnose
 * Gap Analysis 엔진 전체 실행 (Step 1~4)
 * 인증된 사용자만 실행 가능
 */
export async function POST(req: NextRequest) {
  try {
    // 세션 확인
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await req.json() as {
      year: number;
      controlArea?: string;
    };

    // Gap Analysis 엔진 실행 (Step 1~4)
    const result = await executeGapAnalysis(session.user.id, body.year, body.controlArea);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Gap Analysis 실행 오류:', error);
    return NextResponse.json(
      { success: false, error: 'Gap Analysis 실행 중 오류 발생' },
      { status: 500 }
    );
  }
}


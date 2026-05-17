import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { executeGapAnalysis } from '@/lib/ismsp/engine-core';

const prisma = new PrismaClient();

/**
 * POST /api/v1/gap-analysis/diagnose
 * Gap Analysis 엔진 전체 실행 (Step 1~4)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      userId: string;
      year: number;
      controlArea?: string;
    };

    // Gap Analysis 엔진 실행 (Step 1~4)
    const result = await executeGapAnalysis(body.userId, body.year, body.controlArea);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Gap Analysis 실행 오류:', error);
    return NextResponse.json(
      { success: false, error: 'Gap Analysis 실행 중 오류 발생' },
      { status: 500 }
    );
  }
}

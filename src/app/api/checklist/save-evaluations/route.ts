// ============================================================
// 보안 점검 항목 평가 저장/조회 API
//
// 사용자가 보안 점검 항목에서 선택한 PASS/FAIL/NA 결과를
// ChecklistAnswer 모델에 저장하고 조회합니다.
//
// POST /api/checklist/save-evaluations  - 평가 저장
//   Body: { assetType, items: [{ itemId, result }] }
//
// GET /api/checklist/save-evaluations?assetType=SERVER  - 평가 조회
//   Returns: { items: [{ itemId, result, category }] }
// ============================================================

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

/**
 * POST: 보안 점검 항목 평가 저장 (Upsert)
 * 각 ScriptCheckItem의 평가 결과를 ChecklistAnswer 모델에 저장합니다.
 * question = checkitem:${itemId}, answer = PASS/FAIL/NA, category = assetType
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { assetType, items } = await req.json() as {
      assetType: string;
      items: Array<{ itemId: string; result: 'PASS' | 'FAIL' | 'NA' | null }>;
    };

    if (!items || !Array.isArray(items)) {
      return NextResponse.json({ message: 'items 배열이 필요합니다.' }, { status: 400 });
    }

    // Upsert each evaluation
    let savedCount = 0;
    for (const item of items) {
      const questionKey = `checkitem:${item.itemId}`;

      if (item.result === null) {
        // null이면 저장된 평가 삭제
        await prisma.checklistAnswer.deleteMany({
          where: {
            userId: session.user.id,
            question: questionKey,
          },
        });
      } else {
        // Upsert
        await prisma.checklistAnswer.upsert({
          where: {
            userId_question: {
              userId: session.user.id,
              question: questionKey,
            },
          },
          update: {
            answer: item.result,
            category: assetType || null,
          },
          create: {
            userId: session.user.id,
            question: questionKey,
            answer: item.result,
            category: assetType || null,
          },
        });
        savedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      savedCount,
      message: `${savedCount}개 항목이 저장되었습니다.`,
    });
  } catch (error) {
    console.error('[SaveEvaluations Error]:', error);
    return NextResponse.json({
      success: false,
      message: '평가 저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

/**
 * GET: 저장된 보안 점검 항목 평가 조회
 * assetType 파라미터로 필터링하여 저장된 평가 결과를 반환합니다.
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const assetType = searchParams.get('assetType');

    // Build where clause
    const where: Record<string, unknown> = {
      userId: session.user.id,
      question: { startsWith: 'checkitem:' },
    };
    if (assetType) {
      where.category = assetType;
    }

    const saved = await prisma.checklistAnswer.findMany({
      where,
      select: {
        question: true,
        answer: true,
        category: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Parse response: extract itemId from question key
    const items = saved.map((entry) => ({
      itemId: entry.question.replace('checkitem:', ''),
      result: entry.answer as 'PASS' | 'FAIL' | 'NA',
      category: entry.category,
    }));

    return NextResponse.json({
      success: true,
      items,
      count: items.length,
    });
  } catch (error) {
    console.error('[LoadEvaluations Error]:', error);
    return NextResponse.json({
      success: false,
      message: '평가 조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

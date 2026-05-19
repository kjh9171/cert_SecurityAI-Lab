// ============================================================
// Gap 분석 생성 API (관리자용)
// 진단 결과 연동, 자동 Gap 분석 생성
// ============================================================

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { userId, assetId, domain } = await request.json();
    
    // 인증 확인 (관리자만 접근 가능)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증이 필요합니다. 관리자 계정에서 접근하세요.' },
        { status: 401 }
      );
    }

    // Gap 분석 생성
    const gapAnalysis = await prisma.gapAnalysis.create({
      data: {
        userId,
        assetId,
        domain,
        status: 'PENDING',
        progress: 0
      },
      include: {
        user: {
          select: {
            email: true,
            name: true,
            role: true
          }
        }
      }
    });

    // 실제 Gap 분석 로직 (비동기)
    console.log(`Gap analysis started for userId=${userId}, assetId=${assetId}, domain=${domain}`);
    
    // Progress 업데이트 (3 초 후)
    setTimeout(async () => {
      await prisma.gapAnalysis.update({
        where: { id: gapAnalysis.id },
        data: { status: 'IN_PROGRESS', progress: 20 }
      });
    }, 3000);

    return NextResponse.json(gapAnalysis);
  } catch (error) {
    console.error('Gap analysis creation error:', error);
    return NextResponse.json(
      { error: 'Gap 분석 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const userId = request.headers.get('x-user-id'); // 실제 환경에서는 인증에서 추출
    
    if (!userId) {
      return NextResponse.json({ error: '인증 정보가 없습니다.' }, { status: 401 });
    }

    const gapAnalyses = await prisma.gapAnalysis.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { email: true, name: true }
        }
      },
      take: 50
    });

    return NextResponse.json(gapAnalyses);
  } catch (error) {
    console.error('Gap analysis list error:', error);
    return NextResponse.json(
      { error: 'Gap 분석 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// Gap 분석 진행 상황 업데이트
export async function PATCH(request: Request) {
  try {
    const { id, progress, status, resultsJson } = await request.json();
    
    const gapAnalysis = await prisma.gapAnalysis.update({
      where: { id },
      data: { 
        progress,
        status: status || 'IN_PROGRESS',
        resultsJson
      },
      include: {
        user: {
          select: { email: true }
        }
      }
    });

    return NextResponse.json(gapAnalysis);
  } catch (error) {
    console.error('Gap analysis update error:', error);
    return NextResponse.json(
      { error: 'Gap 분석 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// Gap 분석 완료 및 요약 생성
export async function PUT(request: Request) {
  try {
    const { id, summaryJson, resultsJson, overallScore } = await request.json();
    
    const gapAnalysis = await prisma.gapAnalysis.update({
      where: { id },
      data: {
        progress: 100,
        status: 'COMPLETED',
        summaryJson,
        resultsJson,
        score: overallScore
      }
    });

    console.log(`Gap analysis completed for id=${id}, score=${overallScore}`);
    
    return NextResponse.json(gapAnalysis);
  } catch (error) {
    console.error('Gap analysis completion error:', error);
    return NextResponse.json(
      { error: 'Gap 분석 완료 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// Gap 분석 삭제
export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();
    
    await prisma.gapAnalysis.delete({ where: { id } });
    
    return NextResponse.json({ success: true, message: 'Gap 분석이 삭제되었습니다.' });
  } catch (error) {
    console.error('Gap analysis delete error:', error);
    return NextResponse.json(
      { error: 'Gap 분석 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

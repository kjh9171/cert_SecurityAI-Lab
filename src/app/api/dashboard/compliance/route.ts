import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

// ============================================================
// GET /api/dashboard/compliance
//
// 우리 서비스 자체 컴플라이언스 현황 조회
// iSMS-P 통제항목(iSMSControl) 대비 사용자의 체크리스트 답변(ChecklistAnswer) 진행률
// 도메인별로 그룹화하여 반환
// ============================================================
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const userId = session.user.id;

    // 1. 전체 ISMS-P 통제항목을 도메인별로 집계
    const domainGroups = await prisma.iSMSControl.groupBy({
      by: ['domain'],
      _count: { id: true },
      orderBy: { domain: 'asc' },
    });

    // 2. 사용자가 답변한 체크리스트 항목을 category별로 집계
    const answeredGroups = await prisma.checklistAnswer.groupBy({
      by: ['category'],
      where: { userId },
      _count: { id: true },
    });
    const answeredMap = new Map(answeredGroups.map(g => [g.category, g._count.id]));

    // 3. 도메인별 compliance 계산
    const compliance = domainGroups.map((dg) => {
      const domainName = dg.domain;
      const totalItems = dg._count.id;

      const keyword = domainName.replace(/^\d+\.\s*/, '');
      let answeredCount = 0;
      answeredMap.forEach((count, category) => {
        if (category?.includes(keyword) || keyword.includes(category || '')) {
          answeredCount += count;
        }
      });

      const progress = totalItems > 0 ? Math.round((answeredCount / totalItems) * 100) : 0;
      return {
        standard: 'ISMS-P',
        category: domainName,
        progress,
        totalItems,
        completedItems: answeredCount,
      };
    });

    // 4. 전체 종합 항목 추가
    const totalItems = domainGroups.reduce((sum, dg) => sum + dg._count.id, 0);
    const totalAnswered = Array.from(answeredMap.values()).reduce((sum, c) => sum + c, 0);

    return NextResponse.json({
      compliance: [
        ...compliance,
        {
          standard: 'ISMS-P 종합',
          category: '전체 통제항목',
          progress: totalItems > 0 ? Math.round((totalAnswered / totalItems) * 100) : 0,
          totalItems,
          completedItems: totalAnswered,
        },
      ],
    });
  } catch (error) {
    console.error('[Compliance API Error]', error);
    return NextResponse.json(
      {
        compliance: [
          { standard: 'ISMS-P', category: '관리체계 수립 및 운영', progress: 0, totalItems: 0, completedItems: 0 },
          { standard: 'ISMS-P', category: '보호대책 요구사항', progress: 0, totalItems: 0, completedItems: 0 },
          { standard: 'ISMS-P', category: '개인정보보호', progress: 0, totalItems: 0, completedItems: 0 },
        ],
      },
      { status: 200 }
    );
  }
}

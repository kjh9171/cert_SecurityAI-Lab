import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

// ============================================================
// GET /api/dashboard/compliance
//
// ISMS-P 통제항목(iSMSControl) 대비 사용자의 갭분석(GapAnalysis) 준수 현황
// gapAnalysis 테이블을 단일 source of truth로 사용 (ChecklistAnswer 미사용)
// ============================================================
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const currentYear = new Date().getFullYear();

    // 1. 전체 ISMS-P 통제항목을 도메인별로 집계
    const domainGroups = await prisma.iSMSControl.groupBy({
      by: ['domain'],
      _count: { id: true },
      orderBy: { domain: 'asc' },
    });

    // 2. 도메인별 통제 ID 목록
    const allControls = await prisma.iSMSControl.findMany({
      select: { id: true, domain: true },
      orderBy: { order: 'asc' },
    });
    const domainControlMap = new Map<string, string[]>();
    allControls.forEach(c => {
      const list = domainControlMap.get(c.domain) || [];
      list.push(c.id);
      domainControlMap.set(c.domain, list);
    });

    // 3. 사용자의 GapAnalysis 현황 (올해 기준, 없으면 빈 배열)
    const userGaps = await prisma.gapAnalysis.findMany({
      where: { userId, year: currentYear },
      select: { complianceItemId: true, status: true },
    });
    const gapStatusMap = new Map(userGaps.map(g => [g.complianceItemId, g.status]));

    // 4. 도메인별 compliance 계산
    const compliance = domainGroups.map((dg) => {
      const domainName = dg.domain;
      const totalItems = dg._count.id;
      const domainControlIds = domainControlMap.get(domainName) || [];

      let completedCount = 0;
      domainControlIds.forEach((ctrlId) => {
        const status = gapStatusMap.get(ctrlId);
        if (status === 'Y') completedCount += 1;
        else if (status === 'P') completedCount += 0.5;
      });

      const progress = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;
      return {
        standard: 'ISMS-P',
        category: domainName,
        progress,
        totalItems,
        completedItems: userGaps.filter(g => domainControlIds.includes(g.complianceItemId)).length,
      };
    });

    // 5. 전체 종합
    const totalItems = domainGroups.reduce((sum, dg) => sum + dg._count.id, 0);
    const totalScore = userGaps.reduce((acc, g) => acc + (g.status === 'Y' ? 1 : g.status === 'P' ? 0.5 : 0), 0);
    const totalAnswered = userGaps.filter(g => g.status !== 'NA').length;

    return NextResponse.json({
      compliance: [
        ...compliance,
        {
          standard: 'ISMS-P 종합',
          category: '전체 통제항목',
          progress: totalItems > 0 ? Math.round((totalScore / totalItems) * 100) : 0,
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

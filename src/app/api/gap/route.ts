import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { logActivity } from '@/lib/activity';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));
  const compareYear = searchParams.get('compareYear') ? parseInt(searchParams.get('compareYear')!) : null;

  const items = await prisma.iSMSControl.findMany({
    orderBy: [{ domain: 'asc' }, { order: 'asc' }],
  });

  const userRole = session.user.role;
  const userCompany = session.user.company;
  let targetUserIds: string[] = [session.user.id];

  if (userRole === 'ADMIN') {
    targetUserIds = [];
  } else if (userRole === 'MANAGER' && userCompany) {
    const companyUsers = await prisma.user.findMany({
      where: { company: userCompany },
      select: { id: true },
    });
    targetUserIds = companyUsers.map(u => u.id);
  }

  const userIdFilter = targetUserIds.length === 0 ? {} : { userId: { in: targetUserIds } };

  const where: any = { ...userIdFilter, year };
  const userGaps = await prisma.gapAnalysis.findMany({ where });

  const gapMap = new Map<string, Record<string, unknown>>();
  userGaps.forEach((g) => {
    gapMap.set(g.complianceItemId, {
      id: g.id,
      year: g.year,
      status: g.status,
      operationStatus: g.operationStatus,
      certType: g.certType,
      operationDetail: g.operationDetail,
      relatedDocs: g.relatedDocs,
      evidenceRecords: g.evidenceRecords,
      evidence: g.evidence,
      assessment: g.assessment,
      remediation: g.remediation,
      relatedEvidence: g.relatedEvidence,
      interviewee: g.interviewee,
      score: g.score,
      managerName: g.managerName,
      reviewDate: g.reviewDate,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
    });
  });

  // 비교 연도 데이터
  let compareGapMap: Map<string, Record<string, unknown>> | null = null;
  if (compareYear && compareYear !== year) {
    const compareGaps = await prisma.gapAnalysis.findMany({
      where: { ...userIdFilter, year: compareYear },
    });
    compareGapMap = new Map();
    compareGaps.forEach((g) => {
      compareGapMap!.set(g.complianceItemId, {
        year: g.year,
        status: g.status,
        operationStatus: g.operationStatus,
        score: g.score,
      });
    });
  }

  const result = items.map((item) => ({
    ...item,
    gap: gapMap.get(item.id) || null,
    compareGap: compareGapMap?.get(item.id) || null,
  }));

  return NextResponse.json({ items: result, year, compareYear });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const body = await req.json();
  const {
    complianceItemId, year, status,
    operationStatus, certType, operationDetail, relatedDocs, evidenceRecords,
    evidence, assessment, remediation, relatedEvidence, interviewee,
    managerName, reviewDate,
  } = body;

  if (!complianceItemId || !status) {
    return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
  }

  const targetYear = year || new Date().getFullYear();
  const score = status === 'Y' ? 100 : status === 'P' ? 50 : status === 'N' ? 0 : 0;

  // Use a transaction to safely upsert with the composite unique key
  try {
    const existing = await prisma.gapAnalysis.findFirst({
      where: {
        userId: session.user.id,
        complianceItemId,
        year: targetYear,
      },
    });

    const data = {
      status,
      operationStatus: operationStatus || null,
      certType: certType || null,
      operationDetail: operationDetail || null,
      relatedDocs: relatedDocs || null,
      evidenceRecords: evidenceRecords || null,
      evidence: evidence || null,
      assessment: assessment || null,
      remediation: remediation || null,
      relatedEvidence: relatedEvidence || null,
      interviewee: interviewee || null,
      managerName: managerName || null,
      reviewDate: reviewDate ? new Date(reviewDate) : null,
      score,
    };

    let gap;
    if (existing) {
      gap = await prisma.gapAnalysis.update({
        where: { id: existing.id },
        data,
      });
    } else {
      gap = await prisma.gapAnalysis.create({
        data: {
          ...data,
          userId: session.user.id,
          complianceItemId,
          year: targetYear,
        },
      });
    }

    await logActivity({
      userId: session.user.id,
      type: 'GAP_UPDATE',
      action: existing ? '갭분석 업데이트' : '갭분석 생성',
      target: `${gap.complianceItemId} (${targetYear}년)`,
    });

    return NextResponse.json({ gap });
  } catch (error) {
    return NextResponse.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { logActivity } from '@/lib/activity';
import { sanitizeObject, sanitizeText } from '@/lib/sanitize';
import { resolveWorkspace, WorkspaceError, canWrite } from '@/lib/grc/tenancy';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));
  const compareYear = searchParams.get('compareYear') ? parseInt(searchParams.get('compareYear')!) : null;

  const userRole = session.user.role;
  const userCompany = session.user.company;
  let targetUserIds: string[] = [session.user.id];

  const [items] = await Promise.all([
    prisma.iSMSControl.findMany({
      orderBy: [{ domain: 'asc' }, { order: 'asc' }],
    }),
  ]);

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

  // 조직 모드: 조직 소유 GapAnalysis만 반환 (멤버 개인 항목 열람 아님)
  let gapWhere: Prisma.GapAnalysisWhereInput = { ...userIdFilter, year };
  const organizationId = searchParams.get('organizationId') ?? undefined;
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId });
      if (ws.organizationId) gapWhere = { organizationId: ws.organizationId, year };
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return NextResponse.json({ message: error.message }, { status: 403 });
      }
      throw error;
    }
  }

  const compareWhere: Prisma.GapAnalysisWhereInput = organizationId
    ? { year: compareYear ?? undefined }
    : { ...userIdFilter, year: compareYear ?? undefined };
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId });
      if (ws.organizationId) compareWhere.organizationId = ws.organizationId;
    } catch {
      /* 이미 검증된 조직 — 무시 */
    }
  }

  const [userGaps, compareGaps] = await Promise.all([
    prisma.gapAnalysis.findMany({ where: gapWhere }),
    compareYear && compareYear !== year
      ? prisma.gapAnalysis.findMany({
          where: compareWhere,
          select: { complianceItemId: true, year: true, status: true, operationStatus: true, score: true },
        })
      : Promise.resolve([]),
  ]);

  const gapMap = new Map(userGaps.map((g) => [g.complianceItemId, g]));
  const compareGapMap = compareYear && compareYear !== year
    ? new Map(compareGaps.map((g) => [g.complianceItemId, { year: g.year, status: g.status, operationStatus: g.operationStatus, score: g.score }]))
    : null;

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
  const sanitizedBody = sanitizeObject(body);
  const { year: bodyYear } = sanitizedBody;
  const lockYear = bodyYear || new Date().getFullYear();

  // 최종 승인된 연도는 수정 불가
  const finalization = await prisma.yearAssessmentFinalization.findUnique({
    where: {
      userId_year: { userId: session.user.id, year: lockYear },
    },
  });
  if (finalization?.status === 'approved') {
    return NextResponse.json({ message: '최종 승인된 연도는 수정할 수 없습니다. 관리자에게 문의하세요.', locked: true }, { status: 403 });
  }
  const {
    complianceItemId, year, status,
    operationStatus, certType, operationDetail, relatedDocs, evidenceRecords,
    evidence, assessment, remediation, relatedEvidence, interviewee,
    managerName, reviewDate,
    organizationId: rawOrgId,
  } = sanitizedBody;

  let organizationId: string | null = null;
  if (typeof rawOrgId === 'string' && rawOrgId.trim()) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId: rawOrgId.trim() });
      if (!canWrite(ws)) {
        return NextResponse.json({ message: '조직 GAP 항목을 등록할 권한이 없습니다.' }, { status: 403 });
      }
      organizationId = ws.organizationId;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return NextResponse.json({ message: error.message }, { status: 403 });
      }
      throw error;
    }
  }

  if (!complianceItemId || !status) {
    return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
  }

  const targetYear = year || new Date().getFullYear();
  const score = status === 'Y' ? 100 : status === 'P' ? 50 : status === 'N' ? 0 : 0;

  // Use upsert with the composite unique key for atomicity
  // (userId + complianceItemId + year = @@unique)
  try {
    const data = {
      status,
      operationStatus: operationStatus || null,
      certType: sanitizeText(certType) || null,
      operationDetail: sanitizeText(operationDetail) || null,
      relatedDocs: sanitizeText(relatedDocs) || null,
      evidenceRecords: sanitizeText(evidenceRecords) || null,
      evidence: sanitizeText(evidence) || null,
      assessment: sanitizeText(assessment) || null,
      remediation: sanitizeText(remediation) || null,
      relatedEvidence: sanitizeText(relatedEvidence) || null,
      interviewee: sanitizeText(interviewee) || null,
      managerName: sanitizeText(managerName) || null,
      reviewDate: reviewDate ? new Date(reviewDate) : null,
      score,
    };

    const gap = await prisma.gapAnalysis.upsert({
      where: {
        userId_complianceItemId_year: {
          userId: session.user.id,
          complianceItemId,
          year: targetYear,
        },
      },
      create: {
        ...data,
        userId: session.user.id,
        organizationId,
        complianceItemId,
        year: targetYear,
      },
      update: data,
    });

    await logActivity({
      userId: session.user.id,
      type: 'GAP_UPDATE',
      action: '갭분석 업데이트',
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

type GapItemInput = {
  complianceItemId: string;
  status: string;
  operationStatus?: string | null;
  certType?: string | null;
  operationDetail?: string | null;
  relatedDocs?: string | null;
  evidenceRecords?: string | null;
  evidence?: string | null;
  assessment?: string | null;
  remediation?: string | null;
  relatedEvidence?: string | null;
  interviewee?: string | null;
  managerName?: string | null;
  reviewDate?: string | null;
};

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ upgrade: true }, { status: 403 });
  }

  const body = await req.json();
  const sanitizedBody = sanitizeObject(body);
  const { year, items, organizationId: rawOrgId } = sanitizedBody;

  let organizationId: string | null = null;
  if (typeof rawOrgId === 'string' && rawOrgId.trim()) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId: rawOrgId.trim() });
      if (!canWrite(ws)) {
        return NextResponse.json({ message: '조직 GAP 항목을 저장할 권한이 없습니다.' }, { status: 403 });
      }
      organizationId = ws.organizationId;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return NextResponse.json({ message: error.message }, { status: 403 });
      }
      throw error;
    }
  }

  const targetYear = year || new Date().getFullYear();

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ message: '저장할 항목이 없습니다.' }, { status: 400 });
  }

  const finalization = await prisma.yearAssessmentFinalization.findUnique({
    where: {
      userId_year: { userId: session.user.id, year: targetYear },
    },
  });
  if (finalization?.status === 'approved') {
    return NextResponse.json({ message: '최종 승인된 연도는 수정할 수 없습니다. 관리자에게 문의하세요.', locked: true }, { status: 403 });
  }

  const userId = session.user.id;
  const operations = items.map((item: GapItemInput) => {
    const score = item.status === 'Y' ? 100 : item.status === 'P' ? 50 : 0;
    const data = {
      status: item.status,
      operationStatus: item.operationStatus || null,
      certType: sanitizeText(item.certType) || null,
      operationDetail: sanitizeText(item.operationDetail) || null,
      relatedDocs: sanitizeText(item.relatedDocs) || null,
      evidenceRecords: sanitizeText(item.evidenceRecords) || null,
      evidence: sanitizeText(item.evidence) || null,
      assessment: sanitizeText(item.assessment) || null,
      remediation: sanitizeText(item.remediation) || null,
      relatedEvidence: sanitizeText(item.relatedEvidence) || null,
      interviewee: sanitizeText(item.interviewee) || null,
      managerName: sanitizeText(item.managerName) || null,
      reviewDate: item.reviewDate ? new Date(item.reviewDate) : null,
      score,
    };

    return prisma.gapAnalysis.upsert({
      where: {
        userId_complianceItemId_year: {
          userId,
          complianceItemId: item.complianceItemId,
          year: targetYear,
        },
      },
      create: { ...data, userId, organizationId, complianceItemId: item.complianceItemId, year: targetYear },
      update: data,
    });
  });

  try {
    const results = await prisma.$transaction(operations);
    const saved = results.length;

    await logActivity({
      userId: session.user.id,
      type: 'GAP_UPDATE',
      action: '갭분석 일괄 업데이트',
      target: `${saved}개 항목 (${targetYear}년)`,
    });

    return NextResponse.json({ gaps: results, saved, failed: 0 });
  } catch (error) {
    return NextResponse.json({
      message: '일괄 저장 중 오류가 발생했습니다.',
      saved: 0,
      failed: items.length,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateGapAnalysisReport } from '@/lib/document-generator';
import { mapVulnerabilitiesToCompliance, getComplianceSummary } from '@/lib/isms-mapping';

export const dynamic = 'force-dynamic';

// GET /api/documents - 문서 목록 조회 (기존 GET 확장)
// GET /api/documents?reportId={id} - 특정 보고서 문서 조회
// GET /api/documents?type=GAP_ANALYSIS - 유형별 조회

// POST /api/documents/generate - 감사 문서 자동 생성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const { reportId, documentType } = body;

    if (!reportId) {
      return NextResponse.json({ error: '보고서 ID는 필수입니다.' }, { status: 400 });
    }

    // 보고서 조회
    const report = await prisma.auditReport.findUnique({
      where: { id: reportId },
      include: { user: true },
    });

    if (!report) {
      return NextResponse.json({ error: '보고서를 찾을 수 없습니다.' }, { status: 404 });
    }

    // PREMIUM 플랜 확인
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || (user.planType !== 'PREMIUM' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'PREMIUM 플랜 또는 관리자 권한 필요' }, { status: 403 });
    }

    // findings를 ISMS-P/ISO 27001에 매핑
    const rawFindings = (report.findings as any[]) || [];
    const mappedFindings = mapVulnerabilitiesToCompliance(rawFindings);

    // 갭 분석 보고서 생성
    const gapAnalysis = generateGapAnalysisReport(report as any, mappedFindings);

    // 문서에 연결
    const [document] = await prisma.$transaction([
      prisma.document.create({
        data: {
          userId: session.user.id,
          reportId,
          title: gapAnalysis.title,
          type: documentType || 'GAP_ANALYSIS',
          content: JSON.stringify(gapAnalysis),
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      document,
      report: gapAnalysis,
    });
  } catch (error) {
    console.error('Failed to generate document:', error);
    return NextResponse.json({ error: '문서 생성 실패' }, { status: 500 });
  }
}

// PATCH /api/documents/[id] - 문서 수정
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, content } = body;

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: '문서를 찾을 수 없습니다' }, { status: 404 });
    }

    if (doc.userId !== session.user.id) {
      return NextResponse.json({ error: '수정 권한이 없습니다' }, { status: 403 });
    }

    const updated = await prisma.document.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(content && { content: JSON.stringify(content) }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update document:', error);
    return NextResponse.json({ error: '문서 수정 실패' }, { status: 500 });
  }
}

// DELETE /api/documents/[id] - 문서 삭제
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id } = await params;

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: '문서를 찾을 수 없습니다' }, { status: 404 });
    }

    if (doc.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '삭제 권한이 없습니다' }, { status: 403 });
    }

    await prisma.document.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete document:', error);
    return NextResponse.json({ error: '문서 삭제 실패' }, { status: 500 });
  }
}
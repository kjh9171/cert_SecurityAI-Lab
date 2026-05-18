/**
 * PDF 보고서 생성 및 다운로드 API
 * GET /api/report/download?type=gap-analysis|operation-statement|full&year=2026
 */

import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { GapAnalysisPDF } from '@/components/pdf/GapAnalysisPDF';
import { OpStatementPDF } from '@/lib/pdf-generator';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'full';
    const year = parseInt(searchParams.get('year') || '2026');
    const companyName = searchParams.get('company') || (session.user.name || '사용자');

    let pdfBuffer: Buffer;
    let filename: string;

    const gapReports = await prisma.gapReport.findMany({
      where: { userId: session.user.id, year },
      include: { actionPlans: true },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });

    const latestReport = gapReports[0];

    const items = latestReport?.items
      ? (typeof latestReport.items === 'string'
          ? JSON.parse(latestReport.items)
          : latestReport.items)
      : [];

    const summary = {
      implementationRate: latestReport?.overallScore || 0,
      totalControls: items.length || 0,
      compliantCount: items.filter((i: any) => i.assessment === 'Compliant' || i.assessment === 'Y').length,
      partialCount: items.filter((i: any) => i.assessment === 'Partial' || i.assessment === 'P').length,
      nonCompliantCount: items.filter((i: any) => i.assessment === 'Non-Compliant' || i.assessment === 'N').length,
      nACount: items.filter((i: any) => i.assessment === 'N/A' || i.assessment === 'NA').length,
      overallRiskLevel: (latestReport?.overallScore || 0) >= 70 ? 'LOW' : (latestReport?.overallScore || 0) >= 40 ? 'MEDIUM' : 'HIGH',
      criticalGaps: 0,
      highGaps: 0,
      mediumGaps: 0,
      lowGaps: 0,
    };

    const riskAssessments = items
      .filter((item: any) => item.assessment === 'Non-Compliant')
      .map((item: any) => ({
        gapId: item.id || '-',
        controlItem: item.controlItem || item.item,
        requirement: item.description || '',
        likelihood: '보통',
        impact: '보통',
        riskScore: 3,
        category: 'MEDIUM',
        notes: item.currentStatus || '',
      }));

    const actionItems = (latestReport?.actionPlans || []).map((plan: any) => ({
      id: plan.id || '-',
      controlItem: plan.controlItem || plan.title,
      category: plan.category || '보안',
      type: plan.type || '개선',
      title: plan.title,
      description: plan.description || '',
      assignedTo: plan.assignedTo || '보안관리자',
      dueDate: plan.dueDate?.toISOString().split('T')[0] || '-',
      priority: plan.priority || 1,
      riskCategory: plan.riskCategory || 'MEDIUM',
      evidenceRequired: (plan.evidenceRequired as string[]) || [],
    }));

    if (type === 'gap-analysis' || type === 'full') {
      const pdfDoc = (
        <GapAnalysisPDF
          data={{
            companyName,
            reportDate: new Date().toISOString(),
            year,
            summary,
            complianceMatrix: items,
            riskAssessments,
            actionItems,
            aiAnalysis: latestReport?.summary || '분석 결과가 없습니다.',
          }}
        />
      );

      pdfBuffer = await renderToBuffer(pdfDoc);
      filename = `Gap_Analysis_Report_${year}_${new Date().toISOString().split('T')[0]}.pdf`;

    } else if (type === 'operation-statement') {
      const opData = {
        title: 'ISMS-P 운영명세서',
        companyName,
        documentVersion: 'v1.0',
        reviewer: '보안관리자',
        auditDate: new Date().toISOString(),
        scope: '전사 정보보호 관리체계',
        overallStatus: summary.implementationRate >= 80 ? '양호' : summary.implementationRate >= 60 ? '보통' : '미흡',
        implementationRate: summary.implementationRate,
        totalControls: summary.totalControls,
        compliantControls: summary.compliantCount,
        domains: [],
      };

      const pdfDoc = <OpStatementPDF data={opData} />;
      pdfBuffer = await renderToBuffer(pdfDoc);
      filename = `Operation_Statement_${year}_${new Date().toISOString().split('T')[0]}.pdf`;

    } else {
      const pdfDoc = (
        <GapAnalysisPDF
          data={{
            companyName,
            reportDate: new Date().toISOString(),
            year,
            summary,
            complianceMatrix: items,
            riskAssessments,
            actionItems,
            aiAnalysis: latestReport?.summary || '분석 결과가 없습니다.',
          }}
        />
      );

      pdfBuffer = await renderToBuffer(pdfDoc);
      filename = `Final_Audit_Report_${year}_${new Date().toISOString().split('T')[0]}.pdf`;
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });

  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: 'PDF 생성 중 오류가 발생했습니다.', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

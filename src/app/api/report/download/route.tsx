/**
 * PDF 보고서 생성 및 다운로드 API
 * GET /api/report/download?type=gap-analysis|operation-statement|full&year=2026
 */

import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { GapAnalysisPDF } from '@/components/pdf/GapAnalysisPDF';
import { OpStatementPDF } from '@/lib/pdf-generator';
import { executeFullDemoAnalysis, generateOperationStatementDraft } from '@/lib/demo-engine';

export async function GET(request: NextRequest) {
  try {
    // URL 파라미터만 사용 (request.url 은 제거)
    const { searchParams } = new URL('http://localhost' + request.url);
    const type = searchParams.get('type') || 'full';
    const year = parseInt(searchParams.get('year') || '2026');
    const companyName = searchParams.get('company') || 'CERTLAB AI 데모';

    let pdfBuffer: Buffer;
    let filename: string;

    if (type === 'gap-analysis') {
      const analysis = executeFullDemoAnalysis();
      
      const pdfDoc = (
        <GapAnalysisPDF
          data={{
            companyName,
            reportDate: new Date().toISOString(),
            year,
            summary: analysis.summary,
            complianceMatrix: analysis.step2.data.complianceMatrix,
            riskAssessments: analysis.step3.data.assessments,
            actionItems: analysis.step4.data.actionItems,
            aiAnalysis: analysis.aiAnalysis,
          }}
        />
      );

      pdfBuffer = await renderToBuffer(pdfDoc);
      filename = `Gap_Analysis_Report_${year}_${new Date().toISOString().split('T')[0]}.pdf`;

    } else if (type === 'operation-statement') {
      const analysis = executeFullDemoAnalysis();
      const opData = {
        title: 'ISMS-P 운영명세서',
        companyName,
        documentVersion: 'v1.0',
        reviewer: '보안관리자',
        auditDate: new Date().toISOString(),
        scope: searchParams.get('scope') || '전사 정보보호 관리체계',
        overallStatus: analysisSummary(analysis.summary),
        implementationRate: analysis.summary.implementationRate,
        totalControls: analysis.summary.totalControls,
        compliantControls: analysis.summary.compliantCount,
        domains: groupByField(analysis.step2.data.complianceMatrix),
      };

      const pdfDoc = <OpStatementPDF data={opData} />;
      pdfBuffer = await renderToBuffer(pdfDoc);
      filename = `Operation_Statement_${year}_${new Date().toISOString().split('T')[0]}.pdf`;

    } else {
      const analysis = executeFullDemoAnalysis();
      
      const pdfDoc = (
        <GapAnalysisPDF
          data={{
            companyName,
            reportDate: new Date().toISOString(),
            year,
            summary: analysis.summary,
            complianceMatrix: analysis.step2.data.complianceMatrix,
            riskAssessments: analysis.step3.data.assessments,
            actionItems: analysis.step4.data.actionItems,
            aiAnalysis: analysis.aiAnalysis,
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

function analysisSummary(summary: any): string {
  if (summary.implementationRate >= 80) return '양호';
  if (summary.implementationRate >= 60) return '보통';
  return '미흡';
}

function groupByField(complianceMatrix: any[]): Array<{
  domainName: string;
  implementationRate: number;
  status: string;
  totalControls: number;
  controls: Array<{
    name: string;
    standard: string;
    status: string;
    evidence: string;
    responsiblePerson: string;
    findings: Array<{ title: string; severity: string }>;
  }>;
}> {
  const grouped = complianceMatrix.reduce((acc: any, item: any) => {
    if (!acc[item.field]) {
      acc[item.field] = {
        domainName: item.field,
        implementationRate: 0,
        status: '이행',
        totalControls: 0,
        controls: [],
      };
    }
    acc[item.field].totalControls++;
    acc[item.field].controls.push({
      name: `${item.item} - ${item.detail}`,
      standard: item.itemId,
      status: item.assessment === 'Compliant' ? '이행' : item.assessment === 'Partial' ? '모니터링' : '개선필요',
      evidence: item.relatedDocs || '',
      responsiblePerson: '보안관리자',
      findings: item.assessment === 'Non-Compliant' ? [{ title: item.description, severity: 'HIGH' }] : [],
    });
    return acc;
  }, {});

  return Object.values(grouped);
}

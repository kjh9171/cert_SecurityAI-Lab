import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/v1/gap-analysis/reports/:id/pdf
 * Gap Analysis 결과를 PDF 로 변환 및 다운로드 (텍스트 기반)
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Mock gap report - 실제 서비스에서는 Database 에 저장
    const gapReport = JSON.parse(process.env.GAP_REPORTS || '{}')[params.id] || {
      year: 2026,
      items: '[]',
      overallScore: 12.00,
      action_plans: [],
    };

    // JSON items 파싱
    const items = JSON.parse(gapReport.items || '{}');

    // 텍스트 기반 PDF 생성
    const pdfContent = [
      '================================================================================',
      '                    ISMS-P Gap Analysis Report',
      `                              Year: ${gapReport.year}`,
      '================================================================================',
      '',
      '--------------------- 관리자 요약 ---------------------',
      `총 분석 항목: ${items.length}개`,
      `준수 항목: ${(items.filter((s: any) => s.status === 'Y').length)}개`,
      `비준수 항목 (Gap): ${(items.filter((s: any) => s.status === 'N').length || 0)}개`,
      `총 위험 점수: ${gapReport.overallScore?.toFixed(2) || '12.00'}`,
      `개선 조치안: ${gapReport.action_plans?.length || 0}건`,
      '',
      '--------------------- Step 1. 현황 및 흐름 분석 --------------------',
      '정보서비스 흐름도: (Step 1 완료)',
      '개인정보 처리 흐름도: (Step 1 완료)',
      '',
      '--------------------- Step 2. 인증 기준 대비 진단 --------------------',
    ];

    // 통제 항목 현황
    pdfContent.push('통제 항목 현황:');
    items.forEach((item: any) => {
      pdfContent.push(`  ${item.controlItem}: ${item.status} (${item.assessment || 'N/A'})`);
    });

    pdfContent.push(
      '',
      '--------------------- Step 3. 위험 평가 결과 --------------------',
      `HIGH 위험 항목: ${(items.filter((s: any) => s.riskScore >= 7).length || 0)}개`,
      `MEDIUM 위험 항목: ${(items.filter((s: any) => s.riskScore >= 4 && s.riskScore < 7).length || 0)}개`,
      `LOW 위험 항목: ${(items.filter((s: any) => s.riskScore < 4).length || 0)}개`,
      '',
      '--------------------- Step 4. 개선 계획 --------------------',
    );

    if (gapReport.action_plans && gapReport.action_plans.length > 0) {
      pdfContent.push('개선 계획 항목:');
      gapReport.action_plans.forEach((item: any) => {
        pdfContent.push(`  ${item.id}: ${item.title} (${item.assignedTo}) - 기한: ${item.dueDate?.toLocaleDateString() || 'N/A'}`);
      });
    } else {
      pdfContent.push('(개선 계획 없음)');
    }

    pdfContent.push('================================================================================', '');

    // PDF 버퍼 생성 (실제 서비스에서는 @react-pdf/renderer 또는 pdfkit 사용)
    const buffer = Buffer.from(pdfContent.join('\n'), 'utf-8');

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="gap-analysis-report-${params.id}.pdf"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });

  } catch (error) {
    console.error('PDF 생성 오류:', error);
    return NextResponse.json(
      { success: false, error: 'PDF 생성 중 오류 발생' },
      { status: 500 }
    );
  }
}

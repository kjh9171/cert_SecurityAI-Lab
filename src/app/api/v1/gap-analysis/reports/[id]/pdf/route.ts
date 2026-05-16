import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { render } from '@react-pdf/renderer';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

/**
 * POST /api/v1/gap-analysis/reports/:id/pdf
 * Gap Analysis 결과를 PDF 로 변환 및 다운로드
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const gapReport = await prisma.gapAnalysisReport.findUnique({
      where: { id: params.id },
      include: {
        action_plans: true,
        operation_statements: true,
        operation_evidences: true
      }
    });

    if (!gapReport) {
      return NextResponse.json(
        { success: false, error: '보고서를 찾을 수 없습니다' },
        { status: 404 }
      );
    }

    // PDF 렌더링
    const pdfDocument = (
      <div style={{ fontFamily: 'Helvetica', padding: '20px' }}>
        {/* 표지 */}
        <Cover title="ISMS-P Gap Analysis Report" year={gapReport.year} />
        
        {/* 관리자 요약 */}
        <SummarySection data={gapReport} />
        
        {/* Step 1: 현황 분석 */}
        {gapReport.info_flow_diagram && (
          <Step1Section 
            infoFlowDiagram={JSON.stringify(gapReport.info_flow_diagram)}
            dataFlowDiagram={JSON.stringify(gapReport.data_flow_diagram)}
          />
        )}
        
        {/* Step 2: 진단 결과 */}
        {gapReport.compliance_matrix && (
          <Step2Section complianceMatrix={JSON.parse(gapReport.compliance_matrix || '{}')} />
        )}
        
        {/* Step 3: 위험 평가 */}
        {gapReport.total_gap_count > 0 && (
          <Step3Section 
            totalGapCount={gapReport.total_gap_count}
            criticalGaps={gapReport.critical_gaps}
            highGaps={gapReport.high_gaps}
            mediumGaps={gapReport.medium_gaps}
            lowGaps={gapReport.low_gaps}
            overallRiskScore={gapReport.overall_risk_score}
          />
        )}
        
        {/* Step 4: 개선 계획 */}
        {gapReport.total_action_items > 0 && (
          <Step4Section actionItems={gapReport.action_plans} />
        )}
      </div>
    );

    // PDF 파일 생성
    const pdfBuffer = await render(pdfDocument).toBuffer();
    
    // PDF 파일 저장
    const timestamp = Date.now();
    const outputPath = path.join(
      process.cwd(), 
      'public', 
      `gap-analysis-report-${params.id}-${timestamp}.pdf`
    );
    
    fs.writeFileSync(outputPath, pdfBuffer);
    
    // 응답 헤더 설정 (PDF 다운로드)
    return new NextResponse(pdfBuffer, {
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

// --- PDF Components ---

function Cover({ title, year }: { title: string; year: number }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px' }}>
      <h1 style={{ fontSize: 32, marginBottom: 20 }}>{title}</h1>
      <p style={{ fontSize: 18, color: '#666' }}>년도: {year}</p>
      <div style={{ marginTop: 40, border: '1px solid #ccc', padding: 20 }}>
        <p><strong>범위:</strong> ISMS 인증 기준 준수성 평가</p>
        <p><strong>생성일:</strong> {new Date().toLocaleDateString()}</p>
      </div>
    </div>
  );
}

function SummarySection({ data }: { data: any }) {
  return (
    <div style={{ marginTop: 40, padding: '20px', backgroundColor: '#f5f5f5', borderRadius: 8 }}>
      <h2 style={{ fontSize: 16, marginBottom: 10 }}>📊 관리자 요약</h2>
      
      <p><strong>전체 분석 항목:</strong> {data.total_gap_count || 0}개</p>
      <p><strong>준수 항목:</strong> {(data.operation_statements?.filter((s: any) => s.status === 'Y').length || 0)}개</p>
      <p><strong>비준수 항목 (Gap):</strong> {data.total_gap_count || 0}개</p>
      <p><strong>총 위험 점수:</strong> {data.overall_risk_score?.toFixed(2) || '0.00'}</p>
      <p><strong>개선 조치안:</strong> {data.total_action_items || 0}건</p>
    </div>
  );
}

function Step1Section({ infoFlowDiagram, dataFlowDiagram }: any) {
  return (
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 16, marginBottom: 10 }}>Step 1. 현황 및 흐름 분석</h2>
      
      {/* 정보서비스 흐름도 */}
      <div style={{ backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10 }}>
        <p><strong>정보서비스 흐름도:</strong></p>
        <pre style={{ fontSize: 10 }}>{infoFlowDiagram}</pre>
      </div>
      
      {/* 개인정보 처리 흐름도 */}
      <div style={{ backgroundColor: '#fff', padding: 15, borderRadius: 8 }}>
        <p><strong>개인정보 처리 흐름도:</strong></p>
        <pre style={{ fontSize: 10 }}>{dataFlowDiagram}</pre>
      </div>
    </div>
  );
}

function Step2Section({ complianceMatrix }: any) {
  return (
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 16, marginBottom: 10 }}>Step 2. 인증 기준 대비 진단</h2>
      
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #333' }}>
            <th style={{ padding: 8, textAlign: 'left' }}>통제 항목</th>
            <th style={{ padding: 8, textAlign: 'left' }}>현재 상태</th>
            <th style={{ padding: 8, textAlign: 'center' }}>평가</th>
          </tr>
        </thead>
        <tbody>
          {complianceMatrix.map((item: any) => (
            <tr key={item.itemId} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: 8 }}>{item.itemId}</td>
              <td style={{ padding: 8 }}>{item.currentStatus}</td>
              <td style={{ 
                padding: 8, 
                textAlign: 'center',
                backgroundColor: item.assessment === 'Compliant' ? '#d4edda' :
                                 item.assessment === 'Non-Compliant' ? '#f8d7da' :
                                 item.assessment === 'Partial' ? '#fff3cd' : '#e2e3e5',
                color: item.assessment === 'Compliant' ? '#155724' :
                        item.assessment === 'Non-Compliant' ? '#721c24' :
                        item.assessment === 'Partial' ? '#856404' : '#383d41'
              }}>
                {item.assessment}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Step3Section({ totalGapCount, criticalGaps, highGaps, mediumGaps, lowGaps, overallRiskScore }: any) {
  return (
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 16, marginBottom: 10 }}>Step 3. 위험 평가 결과</h2>
      
      {/* 위험 분포 차트 */}
      <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 15 }}>
        <div style={{ textAlign: 'center' }}><p>Crit:{criticalGaps}</p><p style={{ fontSize: 12 }}>CRITICAL</p></div>
        <div style={{ textAlign: 'center' }}><p>Hig:{highGaps}</p><p style={{ fontSize: 12 }}>HIGH</p></div>
        <div style={{ textAlign: 'center' }}><p>Med:{mediumGaps}</p><p style={{ fontSize: 12 }}>MEDIUM</p></div>
        <div style={{ textAlign: 'center' }}><p>Low:{lowGaps}</p><p style={{ fontSize: 12 }}>LOW</p></div>
      </div>
      
      <p><strong>총 Gap 수:</strong> {totalGapCount}개 | <strong>평균 위험 점수:</strong> {overallRiskScore?.toFixed(2)}</p>
    </div>
  );
}

function Step4Section({ actionItems }: any) {
  return (
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 16, marginBottom: 10 }}>Step 4. 개선 계획</h2>
      
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 9 }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #333' }}>
            <th style={{ padding: 6, textAlign: 'left' }}>ID</th>
            <th style={{ padding: 6, textAlign: 'left' }}>조치 항목</th>
            <th style={{ padding: 6, textAlign: 'left' }}>담당자</th>
            <th style={{ padding: 6, textAlign: 'center' }}>기한</th>
          </tr>
        </thead>
        <tbody>
          {actionItems.map((item: any) => (
            <tr key={item.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: 6 }}>{item.id}</td>
              <td style={{ padding: 6 }}>{item.title}</td>
              <td style={{ padding: 6 }}>{item.assignedTo || '-'}</td>
              <td style={{ padding: 6, textAlign: 'center' }}>{item.dueDate?.toLocaleDateString() || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
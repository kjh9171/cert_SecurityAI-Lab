import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { executeGapAnalysis } from '@/lib/ismsp/engine-core';

const prisma = new PrismaClient();

/**
 * POST /api/v1/gap-analysis/diagnose
 * Gap Analysis 엔진 전체 실행 (Step 1~4)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      userId: string;
      year: number;
      controlArea?: string;
    };

    // Gap Analysis 엔진 실행 (Step 1~4)
    const result = await executeGapAnalysis(body.userId, body.year, body.controlArea);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Gap Analysis 실행 오류:', error);
    return NextResponse.json(
      { success: false, error: 'Gap Analysis 실행 중 오류 발생' },
      { status: 500 }
    );
  }
}
    });

    // Compliance Matrix 생성 (Step 2)
    const complianceMatrix = JSON.stringify(
      operationStatements.map(stmt => ({
        itemId: stmt.control_item,
        requirement: `통제 항목 ${stmt.control_item}`,
        currentStatus: stmt.status,
        assessment: stmt.status === 'Y' ? 'Compliant' : 
                     stmt.status === 'N' ? 'Non-Compliant' : 'N/A',
        notes: stmt.content || ''
      }))
    );

    // Step 3: Gap 식별 및 위험 평가 (Step 3)
    const gaps = operationStatements
      .filter(stmt => stmt.status === 'N')
      .map((stmt, index) => ({
        gapId: `G-${String(index + 1).padStart(3, '0')}`,
        controlItem: stmt.control_item,
        requirement: `통제 항목 ${stmt.control_item}`,
        currentStatus: stmt.status,
        assessment: 'Non-Compliant',
        likelihood: '상',
        impact: '큰 영향',
        riskScore: 12, // 상 × 큰 영향 = 3 × 4 = 12
        category: 'HIGH'
      }));

    const totalGapCount = gaps.length;
    const criticalGaps = 0;
    const highGaps = gaps.filter(g => g.riskScore >= 7).length;
    const mediumGaps = gaps.filter(g => g.riskScore >= 4 && g.riskScore < 7).length;
    const lowGaps = gaps.filter(g => g.riskScore < 4).length;
    const overallRiskScore = totalGapCount > 0 ? (gaps.reduce((sum, g) => sum + g.riskScore, 0) / totalGapCount).toFixed(2) : '0.00';

    // Step 4: 개선 계획 생성 (Step 4)
    const actionItems = gaps.map(gap => ({
      id: `A-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      controlItem: gap.controlItem,
      category: '정책개정',
      type: '정책개정',
      title: `${gap.controlItem} 정책개정`,
      description: gap.requirement,
      assignedTo: '보안관리자',
      dueDate: new Date(Date.now() + 86400000 * 30), // 30 일 후
      priority: 1,
      riskCategory: 'HIGH',
      evidenceRequired: ['증적자료']
    }));

    const totalActionItems = actionItems.length;
    const pendingActions = actionItems.filter(a => !a.assignedTo).length;
    const completedActions = 0;

    // Gap Report 생성 및 저장
    const gapReport = await prisma.gapAnalysisReport.create({
      data: {
        user_id: body.userId,
        year: body.year,
        title: `ISMS-P Gap Analysis Report (${body.year})`,
        summary: `${totalGapCount}개 Gap 항목 식별, ${highGaps}개 HIGH 위험 항목 확인`,
        
        // Step 1 결과
        info_flow_diagram: infoFlowDiagram,
        data_flow_diagram: dataFlowDiagram,
        asset_inventory: JSON.stringify([]),
        
        // Step 2 결과
        compliance_matrix: complianceMatrix,
        
        // Step 3 결과
        total_gap_count: totalGapCount,
        critical_gaps: criticalGaps,
        high_gaps: highGaps,
        medium_gaps: mediumGaps,
        low_gaps: lowGaps,
        overall_risk_score: parseFloat(overallRiskScore),
        
        // Step 4 결과
        total_action_items: totalActionItems,
        pending_actions: pendingActions,
        completed_actions: completedActions,
        
        status: 'DRAFT'
      }
    });

    // Action Plan 저장
    for (const item of actionItems) {
      await prisma.actionPlan.create({
        data: {
          gapReportId: gapReport.id,
          controlArea: body.controlArea || '관리체계',
          controlItem: item.controlItem,
          category: item.category,
          type: item.type,
          title: item.title,
          description: item.description,
          assignedTo: item.assignedTo,
          dueDate: item.dueDate,
          priority: item.priority,
          riskCategory: item.riskCategory,
          evidenceRequired: JSON.stringify(item.evidenceRequired),
          status: 'PENDING'
        }
      });
    }

    return NextResponse.json({
      success: true,
      reportId: gapReport.id,
      summary: {
        compliantCount: operationStatements.filter(s => s.status === 'Y').length,
        nonCompliantCount: gaps.length,
        totalGapCount,
        totalActions: totalActionItems
      }
    });

  } catch (error) {
    console.error('Gap Analysis 실행 오류:', error);
    return NextResponse.json(
      { success: false, error: 'Gap Analysis 실행 중 오류 발생' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/v1/gap-analysis/reports/:id
 * Gap Analysis 결과 조회
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const gapReport = await prisma.gapAnalysisReport.findUnique({
      where: { id: params.id },
      include: {
        action_plans: true
      }
    });

    if (!gapReport) {
      return NextResponse.json(
        { success: false, error: '보고서를 찾을 수 없습니다' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: gapReport
    });

  } catch (error) {
    console.error('Gap Analysis 결과 조회 오류:', error);
    return NextResponse.json(
      { success: false, error: '보고서 조회 중 오류 발생' },
      { status: 500 }
    );
  }
}
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  try {
    const { specId, diagnosticId } = await req.json();

    if (!specId && !diagnosticId) {
      return NextResponse.json({ message: 'specId 또는 diagnosticId가 필요합니다.' }, { status: 400 });
    }

    let controlResults: Record<string, { status: string; score: number; vulns: Array<{ checkId: string; title: string }> }> = {};
    let overallScore = 0;
    let totalControls = 0;
    let compliantCount = 0;
    let nonCompliantCount = 0;
    let partialCount = 0;
    let naCount = 0;
    let title = 'ISMS-P Gap 분석 보고서';

    if (diagnosticId) {
      // Get GapAnalysisResult by diagnosticId
      const gapResult = await prisma.gapAnalysisResult.findFirst({
        where: { diagnosticId, userId: session.user.id },
        orderBy: { createdAt: 'desc' },
      });

      if (gapResult) {
        try {
          controlResults = JSON.parse(gapResult.controlResults || '{}');
        } catch { controlResults = {}; }
        overallScore = gapResult.overallScore;
        totalControls = gapResult.totalControls;
        compliantCount = gapResult.compliantCount;
        partialCount = gapResult.partialCount;
        nonCompliantCount = gapResult.gapCount;
        title = '진단 기반 ISMS-P Gap 분석 보고서';
      } else {
        return NextResponse.json({ message: '갭 분석 결과가 없습니다. 먼저 갭 분석을 실행해주세요.' }, { status: 404 });
      }
    } else if (specId) {
      // Get multiple ISMSSpec gap statuses for the report
      const specs = await prisma.iSMSSpec.findMany({
        where: { userId: session.user.id },
        select: { controlId: true, gapStatus: true, gapScore: true, relatedVulns: true },
      });

      compliantCount = specs.filter(s => s.gapStatus === 'compliant').length;
      nonCompliantCount = specs.filter(s => s.gapStatus === 'non_compliant').length;
      partialCount = specs.filter(s => s.gapStatus === 'partial').length;
      naCount = specs.filter(s => !s.gapStatus || s.gapStatus === 'not_applicable').length;
      totalControls = specs.length;
      overallScore = totalControls
        ? Math.round((compliantCount + partialCount * 0.5) / totalControls * 100)
        : 0;

      // Build controlResults from ISMSSpec data
      for (const s of specs) {
        const vulns = s.relatedVulns
          ? safeJsonParse(s.relatedVulns).map(v => ({
              checkId: (v.checkId as string) || '',
              title: (v.title as string) || '',
            }))
          : [];
        controlResults[s.controlId] = {
          status: s.gapStatus || 'not_applicable',
          score: s.gapScore || 100,
          vulns,
        };
      }

      title = 'ISMS-P Spec 기반 Gap 분석 보고서';
    }

    // Build the report
    const severityBreakdown = {
      critical: Object.values(controlResults).filter(r => r.score <= 25).length,
      high: Object.values(controlResults).filter(r => r.score > 25 && r.score <= 50).length,
      medium: Object.values(controlResults).filter(r => r.score > 50 && r.score <= 75).length,
      low: Object.values(controlResults).filter(r => r.score > 75 || r.status === 'compliant').length,
    };

    const findings = Object.entries(controlResults)
      .filter(([_, r]) => r.status !== 'compliant' && r.status !== 'not_applicable')
      .map(([controlCode, r]) => ({
        controlCode,
        status: r.status,
        gapScore: r.score,
        vulnCount: r.vulns.length,
        priority: r.score <= 25 ? 'CRITICAL' : r.score <= 50 ? 'HIGH' : 'MEDIUM',
      }))
      .sort((a, b) => (a.gapScore || 0) - (b.gapScore || 0));

    const report = {
      generatedAt: new Date().toISOString(),
      generatedBy: session.user.name || session.user.email,
      title,
      overall: {
        overallScore,
        compliant: compliantCount,
        partiallyCompliant: partialCount,
        nonCompliant: nonCompliantCount,
        notApplicable: naCount,
        total: totalControls,
      },
      severityBreakdown,
      findings,
    };

    return NextResponse.json({ success: true, report });
  } catch (error) {
    console.error('[Gap Analysis Report Error]', error);
    return NextResponse.json({ message: '리포트 생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

function safeJsonParse(str: string): Record<string, unknown>[] {
  try { const r = JSON.parse(str); return Array.isArray(r) ? r : []; } catch { return []; }
}

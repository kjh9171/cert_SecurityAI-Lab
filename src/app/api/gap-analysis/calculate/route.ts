import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { notifyGapDetected } from '@/lib/notifications';

const DEDUCTION_MAP: Record<string, Record<string, number>> = {
  VULNERABLE: { HIGH: 40, MEDIUM: 25, LOW: 10 },
  WARNING: { HIGH: 20, MEDIUM: 10, LOW: 5 },
  SAFE: { HIGH: 0, MEDIUM: 0, LOW: 0 },
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
  }

  try {
    const { diagnosticId } = await req.json();
    if (!diagnosticId) {
      return NextResponse.json({ message: 'diagnosticId가 필요합니다.' }, { status: 400 });
    }

    // 1. Fetch diagnostic with vulnerabilities
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id: diagnosticId, userId: session.user.id },
    });
    if (!diagnostic) {
      return NextResponse.json({ message: '진단을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Parse vulnerabilities from the diagnostic
    let checks: Array<{ id: string; checkId?: string; title?: string; result: string; severity: string }> = [];
    try {
      if (diagnostic.vulnerabilities) {
        const parsed = JSON.parse(diagnostic.vulnerabilities);
        checks = Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // If vulnerabilities is not valid JSON, treat as empty
    }

    if (checks.length === 0) {
      return NextResponse.json({ message: '분석할 취약점 데이터가 없습니다.' }, { status: 400 });
    }

    // 2. Fetch all ISMS controls and mappings
    const controls = await prisma.iSMSControl.findMany({ orderBy: { order: 'asc' } });
    const mappings = await prisma.vulnISMSMapping.findMany();

    // Build mapping lookup: checkId -> [{ controlId, impactLevel }]
    const mappingLookup = new Map<string, Array<{ controlId: string; impactLevel: string }>>();
    for (const m of mappings) {
      if (!mappingLookup.has(m.checkId)) mappingLookup.set(m.checkId, []);
      mappingLookup.get(m.checkId)!.push({ controlId: m.controlId, impactLevel: m.impactLevel });
    }

    // 3. Calculate per-control scores
    const controlResults: Record<string, { status: string; score: number; vulns: Array<{ checkId: string; title: string; result: string; severity: string }> }> = {};

    for (const control of controls) {
      controlResults[control.code] = {
        status: 'not_applicable',
        score: 100,
        vulns: [],
      };
    }

    for (const check of checks) {
      const checkId = check.id || check.checkId;
      if (!checkId) continue;
      const mappedControls = mappingLookup.get(checkId);
      if (!mappedControls) continue;

      for (const mc of mappedControls) {
        if (!controlResults[mc.controlId]) continue;

        // 진단 데이터의 severity는 대소문자 혼용 가능 → 대문자 통일
        const result = (check.result || 'WARNING').toUpperCase();
        const severity = (check.severity || 'MEDIUM').toUpperCase();
        const deduction = DEDUCTION_MAP[result]?.[severity] ?? 10;

        controlResults[mc.controlId].vulns.push({
          checkId,
          title: check.title || '',
          result,
          severity,
        });
        controlResults[mc.controlId].score = Math.max(0, controlResults[mc.controlId].score - deduction);
      }
    }

    // Determine status for each control
    let compliantCount = 0;
    let partialCount = 0;
    let gapCount = 0;

    for (const [code, result] of Object.entries(controlResults)) {
      if (result.vulns.length === 0) {
        result.status = 'not_applicable';
      } else if (result.score >= 80) {
        result.status = 'compliant';
        compliantCount++;
      } else if (result.score >= 40) {
        result.status = 'partial';
        partialCount++;
      } else {
        result.status = 'non_compliant';
        gapCount++;
      }
    }

    // 4. Calculate category scores
    const categoryScores: Record<string, { total: number; score: number }> = {};
    for (const control of controls) {
      if (!categoryScores[control.domain]) {
        categoryScores[control.domain] = { total: 0, score: 0 };
      }
      const r = controlResults[control.code];
      if (r && r.vulns.length > 0) {
        categoryScores[control.domain].total++;
        categoryScores[control.domain].score += r.score;
      }
    }

    const categoryScoreAvg: Record<string, number> = {};
    for (const [domain, data] of Object.entries(categoryScores)) {
      categoryScoreAvg[domain] = data.total > 0 ? Math.round(data.score / data.total) : 0;
    }

    const totalAssessed = compliantCount + partialCount + gapCount;
    const overallScore = totalAssessed > 0
      ? Math.round(((compliantCount * 100 + partialCount * 50) / (totalAssessed * 100)) * 100)
      : 0;

    // 5. Save result
    const result = await prisma.gapAnalysisResult.create({
      data: {
        userId: session.user.id,
        diagnosticId,
        totalControls: controls.length,
        compliantCount,
        partialCount,
        gapCount,
        overallScore,
        categoryScores: JSON.stringify(categoryScoreAvg),
        controlResults: JSON.stringify(controlResults),
      },
    });

    // 6. Create notifications for non_compliant items & update ISMS specs
    const nonCompliantItems = Object.entries(controlResults)
      .filter(([_, r]) => r.status === 'non_compliant')
      .slice(0, 5); // Limit to top 5 to avoid notification spam

    for (const [controlCode, r] of nonCompliantItems) {
      const control = controls.find(c => c.code === controlCode);
      if (control) {
        await notifyGapDetected(session.user.id, controlCode, control.title, r.vulns.length);

        const existingSpec = await prisma.iSMSSpec.findFirst({
          where: { userId: session.user.id, controlId: controlCode },
          orderBy: { version: 'desc' },
        });
        if (existingSpec) {
          await prisma.iSMSSpec.update({
            where: { id: existingSpec.id },
            data: {
              gapStatus: 'non_compliant',
              gapScore: r.score,
              relatedVulns: JSON.stringify(r.vulns),
              lastGapSync: new Date(),
            },
          });
        }
      }
    }

    return NextResponse.json({
      result: {
        ...result,
        categoryScores: categoryScoreAvg,
        controlResults,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('[GapAnalysis Calculate Error]', error);
    return NextResponse.json({
      message: '갭분석 계산 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

/**
 * 서버진단 결과 저장 API
 * POST /api/diagnose/save
 */

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await request.json();
    const { systemInfo, results, fileName } = body;

    if (!results || !Array.isArray(results)) {
      return NextResponse.json({ error: '유효하지 않은 진단 데이터' }, { status: 400 });
    }

    const goodCount = results.filter((r: any) => r.result === 'GOOD').length;
    const badCount = results.filter((r: any) => r.result === 'BAD').length;
    const naCount = results.filter((r: any) => r.result === 'N/A').length;
    const totalChecks = results.length;
    const activeTotal = totalChecks - naCount;
    const score = activeTotal > 0 ? Math.round((goodCount / activeTotal) * 100) : 0;

    const diagnosis = await prisma.serverDiagnosis.create({
      data: {
        userId: session.user.id,
        fileName: fileName || 'unknown.txt',
        hostname: systemInfo?.hostname || 'unknown',
        os: systemInfo?.os,
        ipAddress: systemInfo?.ip,
        diagnosisDate: systemInfo?.date,
        totalChecks,
        goodCount,
        badCount,
        naCount,
        score,
        results: results,
      },
    });

    await logActivity({
      userId: session.user.id,
      userName: session.user.name || undefined,
      userEmail: session.user.email || undefined,
      actionType: 'ServerDiagnosis_Save',
      targetResource: '/api/diagnose/save',
      method: 'POST',
      targetId: diagnosis.id,
      metadata: {
        hostname: systemInfo?.hostname,
        totalChecks,
        score,
        badCount,
      },
    });

    await prisma.user.update({
      where: { id: session.user.id },
      data: { diagnosisCount: { increment: 1 } },
    });

    return NextResponse.json({
      success: true,
      reportId: diagnosis.id,
      score,
      totalChecks,
      badCount,
    });

  } catch (error) {
    console.error('Diagnosis save error:', error);
    return NextResponse.json(
      { error: '진단 결과 저장 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

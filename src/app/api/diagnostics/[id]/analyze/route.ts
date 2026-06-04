import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { analyzeScanContent } from '@/lib/ai';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id } = params;

  try {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id, userId: session.user.id },
      select: { id: true, status: true, vulnerabilities: true, ipAddress: true },
    });
    if (!diagnostic) {
      return NextResponse.json({ message: '진단을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Update status to analyzing
    await prisma.diagnostic.update({
      where: { id },
      data: { status: 'RUNNING' },
    });

    // Run AI analysis
    // Wrap the stored vulnerabilities array in a diagnostic-result envelope
    // so basicAnalyze() can digest it even without Gemini (array starts with [,
    // not {, so it would otherwise fall through to TXT parsing and fail)
    const vulnArray = diagnostic.vulnerabilities || '[]';
    let analysisInput: string;
    try {
      const parsed = JSON.parse(vulnArray);
      analysisInput = JSON.stringify({ findings: Array.isArray(parsed) ? parsed : [] });
    } catch {
      analysisInput = vulnArray;
    }
    const analysisResult = await analyzeScanContent(analysisInput, `diagnostic_${id}.json`);

    // Update diagnostic with analysis results
    await prisma.diagnostic.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    // Auto-trigger gap analysis
    try {
      await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3001'}/api/gap-analysis/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnosticId: id }),
      });
    } catch {
      console.warn('[Analyze] Gap analysis trigger failed (non-blocking)');
    }

    return NextResponse.json({
      success: true,
      analysis: analysisResult,
      message: 'AI 분석이 완료되었습니다.',
    });
  } catch (error) {
    console.error('[Diagnostic Analyze Error]', error);
    // Mark as failed
    await prisma.diagnostic.update({
      where: { id },
      data: { status: 'FAILED' },
    }).catch(() => {});
    return NextResponse.json({
      message: 'AI 분석 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

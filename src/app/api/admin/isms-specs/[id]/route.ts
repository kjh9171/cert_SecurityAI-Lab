import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  // Only admin can access this endpoint
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자만 접근 가능합니다.' }, { status: 403 });
  }

  const { id } = params;

  try {
    const spec = await prisma.iSMSSpec.findUnique({
      where: { id },
      include: {
        control: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!spec) {
      return NextResponse.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Fetch latest GapAnalysisResult for the spec's user for context
    const latestGapResult = await prisma.gapAnalysisResult.findFirst({
      where: { userId: spec.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        overallScore: true,
        compliantCount: true,
        partialCount: true,
        gapCount: true,
        totalControls: true,
        createdAt: true,
      },
    });

    // Parse relatedVulns
    const relatedVulns = spec.relatedVulns
      ? safeJsonParse(spec.relatedVulns)
      : [];

    return NextResponse.json({
      spec: {
        ...spec,
        relatedVulns,
        gapResults: latestGapResult ? [latestGapResult] : [],
      },
      metadata: {
        gapStatus: spec.gapStatus,
        gapScore: spec.gapScore,
        relatedVulnCount: relatedVulns.length,
        lastGapSync: spec.lastGapSync,
        overallSummary: latestGapResult
          ? {
              overallScore: latestGapResult.overallScore,
              compliant: latestGapResult.compliantCount,
              nonCompliant: latestGapResult.gapCount,
              partial: latestGapResult.partialCount,
              total: latestGapResult.totalControls,
            }
          : null,
      },
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('[Admin ISMS Spec Detail Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

function safeJsonParse(str: string): unknown[] {
  try { return JSON.parse(str); } catch { return []; }
}

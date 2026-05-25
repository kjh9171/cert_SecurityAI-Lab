import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { generateEvaluationDraft } from '@/lib/ai';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { diagnosticId, specId } = await req.json();

    if (!diagnosticId && !specId) {
      return NextResponse.json({ message: 'diagnosticId 또는 specId가 필요합니다.' }, { status: 400 });
    }

    let diagnosticData: Record<string, unknown> = {};
    let specData: Record<string, unknown> = {};

    if (diagnosticId) {
      const diagnostic = await prisma.diagnostic.findUnique({
        where: { id: diagnosticId },
        include: {
          asset: true,
        },
      });
      if (!diagnostic) {
        return NextResponse.json({ message: '진단을 찾을 수 없습니다.' }, { status: 404 });
      }
      diagnosticData = {
        id: diagnostic.id,
        ipAddress: diagnostic.ipAddress,
        osInfo: diagnostic.osInfo,
        hostname: diagnostic.hostname,
        vulnerabilities: JSON.parse(diagnostic.vulnerabilities || '[]'),
      };
    }

    if (specId) {
      const spec = await prisma.iSMSSpec.findUnique({
        where: { id: specId },
        include: { control: true },
      });
      if (spec) {
        const latestGapResult = await prisma.gapAnalysisResult.findFirst({
          where: { userId: spec.userId },
          orderBy: { createdAt: 'desc' },
          select: { overallScore: true, controlResults: true, createdAt: true },
        });

        specData = {
          id: spec.id,
          controlTitle: spec.control?.title,
          controlCode: spec.controlId,
          gapScore: spec.gapScore,
          gapStatus: spec.gapStatus,
          status: spec.status,
          latestGapResult,
        };
      }
    }

    // Generate AI draft content
    const draft = await generateEvaluationDraft({
      diagnostic: diagnosticData,
      spec: specData,
    });

    return NextResponse.json({
      success: true,
      draft,
      message: 'AI 평가 초안이 생성되었습니다.',
    });
  } catch (error) {
    console.error('[Evaluation AI Draft Error]', error);
    return NextResponse.json({
      message: 'AI 초안 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

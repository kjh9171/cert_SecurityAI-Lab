import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const { id } = params;

  try {
    const spec = await prisma.iSMSSpec.findUnique({
      where: { id },
      include: { control: true },
    });

    if (!spec) {
      return NextResponse.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, { status: 404 });
    }
    if (spec.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
    }

    // Fetch latest gap analysis results for this user for context
    const latestGapResult = await prisma.gapAnalysisResult.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });

    // Parse controlResults to find this specific control
    let controlDetail: Record<string, unknown> = {};
    if (latestGapResult?.controlResults) {
      try {
        const allResults = JSON.parse(latestGapResult.controlResults) as Record<string, unknown>;
        controlDetail = (allResults[spec.controlId] as Record<string, unknown>) || {};
      } catch { /* ignore parse errors */ }
    }

    // Stats from ISMSSpec's own gap fields
    const stats = {
      gapScore: spec.gapScore,
      gapStatus: spec.gapStatus,
      relatedVulnCount: spec.relatedVulns ? safeJsonParse(spec.relatedVulns).length : 0,
      overallScore: latestGapResult?.overallScore ?? null,
      lastGapSync: spec.lastGapSync,
    };

    return NextResponse.json({
      spec,
      stats,
      controlDetail,
      latestGapResult: latestGapResult
        ? { id: latestGapResult.id, overallScore: latestGapResult.overallScore, createdAt: latestGapResult.createdAt }
        : null,
    });
  } catch (error) {
    console.error('[Gap Analysis Detail Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

function safeJsonParse(str: string): unknown[] {
  try { return JSON.parse(str); } catch { return []; }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const { id } = params;
  const body = await req.json();

  try {
    const spec = await prisma.iSMSSpec.findUnique({ where: { id } });
    if (!spec) {
      return NextResponse.json({ message: 'ISMS Spec을 찾을 수 없습니다.' }, { status: 404 });
    }
    if (spec.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
    }

    const allowedFields = ['gapStatus', 'gapScore', 'status', 'improvementPlan', 'adminComment'];
    const updateData: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) updateData[key] = body[key];
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ message: '업데이트할 필드가 없습니다.' }, { status: 400 });
    }

    const updated = await prisma.iSMSSpec.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ spec: updated, message: '업데이트되었습니다.' });
  } catch (error) {
    console.error('[Gap Analysis Update Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

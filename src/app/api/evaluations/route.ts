import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const diagnosticId = searchParams.get('diagnosticId');
  const checkId = searchParams.get('checkId');

  try {
    // 단건 조회
    if (id) {
      const evaluation = await prisma.evaluation.findUnique({
        where: { id },
        include: {
          diagnostic: { select: { ipAddress: true, hostname: true, createdAt: true } },
          control: { select: { title: true, domain: true } },
        },
      });
      if (!evaluation) {
        return NextResponse.json({ message: '평가를 찾을 수 없습니다.' }, { status: 404 });
      }
      if (evaluation.userId !== session.user.id) {
        return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
      }
      return NextResponse.json({ evaluation });
    }

    // 목록 조회 (진단별 또는 체크항목별)
    const where: Record<string, unknown> = { userId: session.user.id };
    if (diagnosticId) where.diagnosticId = diagnosticId;
    if (checkId) where.checkId = checkId;

    const evaluations = await prisma.evaluation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        diagnostic: { select: { ipAddress: true, hostname: true } },
        control: { select: { title: true, domain: true } },
      },
    });

    return NextResponse.json({ evaluations });
  } catch (error) {
    return NextResponse.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      diagnosticId, checkId, originalSeverity, adjustedSeverity,
      confidentiality, integrity, availability, situationDesc,
      complianceStatus, ismsControls, remediationPlan, ownerName,
      remediationMethod, dueDate, verificationMethod, isCompleted,
      completionDate, isVerified, evidenceConfirmed,
    } = body;

    if (!diagnosticId || !checkId) {
      return NextResponse.json({
        message: 'diagnosticId와 checkId는 필수입니다.',
      }, { status: 400 });
    }

    // 기존 평가가 있으면 업데이트(UPSERT), 없으면 생성
    const existing = await prisma.evaluation.findFirst({
      where: {
        diagnosticId,
        checkId,
        userId: session.user.id,
      },
    });

    const data = {
      adjustedSeverity: adjustedSeverity || null,
      confidentiality: confidentiality || null,
      integrity: integrity || null,
      availability: availability || null,
      situationDesc: situationDesc || null,
      complianceStatus: complianceStatus || null,
      ismsControls: ismsControls ? JSON.stringify(ismsControls) : null,
      remediationPlan: remediationPlan || null,
      ownerName: ownerName || null,
      remediationMethod: remediationMethod || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      verificationMethod: verificationMethod || null,
      isCompleted: isCompleted || false,
      completionDate: completionDate ? new Date(completionDate) : null,
      isVerified: isVerified || false,
      evidenceConfirmed: evidenceConfirmed || false,
    };

    let evaluation;
    if (existing) {
      evaluation = await prisma.evaluation.update({
        where: { id: existing.id },
        data,
      });
    } else {
      evaluation = await prisma.evaluation.create({
        data: {
          diagnosticId,
          userId: session.user.id,
          checkId,
          originalSeverity: originalSeverity || 'MEDIUM',
          ...data,
        },
      });
    }

    const status = existing ? 200 : 201;
    return NextResponse.json({ evaluation }, { status });
  } catch (error) {
    return NextResponse.json({
      message: '평가 저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  try {
    const evaluation = await prisma.evaluation.findUnique({ where: { id } });
    if (!evaluation) {
      return NextResponse.json({ message: '평가를 찾을 수 없습니다.' }, { status: 404 });
    }
    if (evaluation.userId !== session.user.id) {
      return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
    }

    await prisma.evaluation.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({
      message: '삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

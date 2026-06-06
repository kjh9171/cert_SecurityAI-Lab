import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const controlId = searchParams.get('controlId');
  const id = searchParams.get('id');

  try {
    if (id) {
      const spec = await prisma.iSMSSpec.findUnique({
        where: { id },
        include: { control: { select: { code: true, title: true, domain: true, area: true, objective: true } } },
      });
      if (!spec) return NextResponse.json({ message: '명세서를 찾을 수 없습니다.' }, { status: 404 });
      if (spec.userId !== session.user.id) return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
      return NextResponse.json({ spec });
    }

    if (controlId) {
      // 특정 통제항목의 최신 버전 명세서
      const spec = await prisma.iSMSSpec.findFirst({
        where: { userId: session.user.id, controlId },
        orderBy: { version: 'desc' },
        include: { control: { select: { code: true, title: true, domain: true, area: true, objective: true, requirement: true } } },
      });
      return NextResponse.json({ spec });
    }

    // 전체 목록 (최신 버전만)
    const specs = await prisma.iSMSSpec.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      include: { control: { select: { code: true, title: true, domain: true, area: true } } },
      // prisma does not support distinct on a relation field directly, so we group client-side
    });

    // Deduplicate by controlId, keeping only the latest version
    const latestByControl = new Map<string, typeof specs[0]>();
    for (const spec of specs) {
      const existing = latestByControl.get(spec.controlId);
      if (!existing || spec.version > existing.version) {
        latestByControl.set(spec.controlId, spec);
      }
    }

    return NextResponse.json({ specs: Array.from(latestByControl.values()) });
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

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      controlId, status, complianceStatus, situationDesc, evidenceDesc,
      ownerDept, ownerName, relatedDocs, reviewCycle, lastReviewDate, nextReviewDate,
      improvementPlan, improvementDueDate, evidenceFiles,
      gapStatus, gapScore, relatedVulns, adminComment,
    } = body;

    if (!controlId) {
      return NextResponse.json({ message: '통제항목 코드(controlId)는 필수입니다.' }, { status: 400 });
    }

    // Check if control exists
    const control = await prisma.iSMSControl.findUnique({ where: { code: controlId } });
    if (!control) {
      return NextResponse.json({ message: '존재하지 않는 통제항목입니다.' }, { status: 404 });
    }

    // Get current version and increment
    const existingSpec = await prisma.iSMSSpec.findFirst({
      where: { userId: session.user.id, controlId },
      orderBy: { version: 'desc' },
    });
    const newVersion = existingSpec ? existingSpec.version + 1 : 1;

    const spec = await prisma.iSMSSpec.create({
      data: {
        userId: session.user.id,
        controlId,
        version: newVersion,
        status: status || 'draft',
        complianceStatus: complianceStatus || 'not_applicable',
        situationDesc: situationDesc || null,
        evidenceDesc: evidenceDesc || null,
        ownerDept: ownerDept || null,
        ownerName: ownerName || null,
        relatedDocs: relatedDocs || null,
        reviewCycle: reviewCycle || null,
        lastReviewDate: lastReviewDate ? new Date(lastReviewDate) : null,
        nextReviewDate: nextReviewDate ? new Date(nextReviewDate) : null,
        improvementPlan: improvementPlan || null,
        improvementDueDate: improvementDueDate ? new Date(improvementDueDate) : null,
        evidenceFiles: evidenceFiles || null,
        gapStatus: gapStatus || null,
        gapScore: gapScore ?? null,
        relatedVulns: relatedVulns || null,
        adminComment: adminComment || null,
      },
    });

    return NextResponse.json({ spec }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      message: '명세서 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '프로 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, ...updateFields } = body;

    if (!id) {
      return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.iSMSSpec.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ message: '명세서를 찾을 수 없습니다.' }, { status: 404 });
    if (existing.userId !== session.user.id) return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });

    const data: Record<string, unknown> = {};
    const stringFields = ['status', 'complianceStatus', 'situationDesc', 'evidenceDesc', 'ownerDept', 'ownerName', 'relatedDocs', 'reviewCycle', 'improvementPlan', 'evidenceFiles', 'gapStatus', 'relatedVulns', 'adminComment'];
    const numberFields = ['gapScore'];
    const dateFields = ['lastReviewDate', 'nextReviewDate', 'improvementDueDate'];

    for (const field of stringFields) {
      if (field in updateFields) data[field] = updateFields[field];
    }
    for (const field of numberFields) {
      if (field in updateFields) data[field] = updateFields[field];
    }
    for (const field of dateFields) {
      if (updateFields[field]) data[field] = new Date(updateFields[field]);
    }

    const spec = await prisma.iSMSSpec.update({ where: { id }, data });
    return NextResponse.json({ spec });
  } catch (error) {
    return NextResponse.json({
      message: '수정 중 오류가 발생했습니다.',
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
  if (!id) return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });

  try {
    const spec = await prisma.iSMSSpec.findUnique({ where: { id } });
    if (!spec) return NextResponse.json({ message: '명세서를 찾을 수 없습니다.' }, { status: 404 });
    if (spec.userId !== session.user.id) return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });

    await prisma.iSMSSpec.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({
      message: '삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

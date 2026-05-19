import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year') || '2026');

    const items = await prisma.gapAnalysisItem.findMany({
      where: { userId: session.user.id, year },
      orderBy: [{ controlArea: 'asc' }, { controlItem: 'asc' }],
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error('Failed to fetch gap analysis items:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const {
      year,
      controlArea,
      controlItem,
      controlPurpose,
      virtualAsset,
      mainCheckItems,
      evaluation,
      currentStatus,
      assessment,
      score,
      improvementPlan,
      relatedEvidence,
      interviewTarget,
    } = body;

    if (!controlArea || !controlItem || !controlPurpose || !mainCheckItems) {
      return NextResponse.json({ error: '필수 필드 누락' }, { status: 400 });
    }

    const item = await prisma.gapAnalysisItem.create({
      data: {
        userId: session.user.id,
        year: year || 2026,
        controlArea,
        controlItem,
        controlPurpose,
        virtualAsset,
        mainCheckItems,
        evaluation,
        currentStatus,
        assessment,
        score,
        improvementPlan,
        relatedEvidence,
        interviewTarget,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error('Failed to create gap analysis item:', error);
    return NextResponse.json({ error: '생성 실패' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID 필요' }, { status: 400 });
    }

    const item = await prisma.gapAnalysisItem.update({
      where: { id, userId: session.user.id },
      data,
    });

    return NextResponse.json({ item });
  } catch (error) {
    console.error('Failed to update gap analysis item:', error);
    return NextResponse.json({ error: '수정 실패' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID 필요' }, { status: 400 });
    }

    await prisma.gapAnalysisItem.delete({ where: { id, userId: session.user.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete gap analysis item:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}

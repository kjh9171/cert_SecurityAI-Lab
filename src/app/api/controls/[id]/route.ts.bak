import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id: controlId } = await params;
    const body = await request.json();
    const { status, evidence, note } = body;

    const control = await prisma.controlItem.findUnique({ where: { id: controlId } });
    if (!control) {
      return NextResponse.json({ error: '통제항목을 찾을 수 없습니다' }, { status: 404 });
    }

    const userStatus = await prisma.userControlStatus.upsert({
      where: {
        userId_controlId: { userId: session.user.id, controlId },
      },
      update: {
        ...(status !== undefined && { status }),
        ...(evidence !== undefined && { evidence }),
        ...(note !== undefined && { note }),
        reviewedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        controlId,
        status: status || '수립',
        evidence: evidence || '',
        note: note || '',
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json(userStatus);
  } catch (error) {
    console.error('Failed to update control status:', error);
    return NextResponse.json({ error: '상태 업데이트 실패' }, { status: 500 });
  }
}

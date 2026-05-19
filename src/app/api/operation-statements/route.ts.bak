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

    const statements = await prisma.operationStatement.findMany({
      where: { userId: session.user.id, year },
      include: { evidences: { orderBy: { createdAt: 'desc' } } },
      orderBy: [{ field: 'asc' }, { item: 'asc' }, { detail: 'asc' }],
    });

    return NextResponse.json({ statements });
  } catch (error) {
    console.error('Failed to fetch operation statements:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const { id, operationStatus, certType, operationDetail, nonSelectReason, relatedDocs, evidenceRecord } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID 필요' }, { status: 400 });
    }

    const statement = await prisma.operationStatement.update({
      where: { id, userId: session.user.id },
      data: {
        operationStatus,
        certType,
        operationDetail,
        nonSelectReason,
        relatedDocs,
        evidenceRecord,
      },
    });

    return NextResponse.json({ statement });
  } catch (error) {
    console.error('Failed to update operation statement:', error);
    return NextResponse.json({ error: '수정 실패' }, { status: 500 });
  }
}

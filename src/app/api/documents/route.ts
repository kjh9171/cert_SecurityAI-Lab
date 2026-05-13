import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const reportId = searchParams.get('reportId');

    const where: any = { userId: session.user.id };

    if (reportId) where.reportId = reportId;
    if (type) where.type = type;

    const documents = await prisma.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(documents);
  } catch (error) {
    console.error('Failed to fetch documents:', error);
    return NextResponse.json({ error: '문서 조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || user.planType !== 'PREMIUM') {
      return NextResponse.json({ error: 'PREMIUM 플랜 필요' }, { status: 403 });
    }

    const body = await request.json();
    const { title, type, content, reportId } = body;

    const document = await prisma.document.create({
      data: {
        userId: user.id,
        title,
        type: type || 'GAP_ANALYSIS',
        content: JSON.stringify(content),
        reportId,
      },
    });

    return NextResponse.json(document);
  } catch (error) {
    console.error('Failed to create document:', error);
    return NextResponse.json({ error: '문서 생성 실패' }, { status: 500 });
  }
}
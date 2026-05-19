import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateDocument } from '@/lib/document-generator';

export const dynamic = 'force-dynamic';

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
    if (type) where.type = type;
    if (reportId) where.reportId = reportId;

    const documents = await prisma.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ documents });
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
    if (!user || (user.planType !== 'PREMIUM' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'PREMIUM 플랜 또는 관리자 권한 필요' }, { status: 403 });
    }

    const body = await request.json();
    const { documentType, reportId, title, content } = body;

    if (reportId) {
      const report = await prisma.auditReport.findUnique({
        where: { id: reportId },
        include: { user: true },
      });
      if (!report) {
        return NextResponse.json({ error: '보고서를 찾을 수 없습니다' }, { status: 404 });
      }

      const doc = await generateDocument(report, user, documentType || 'GAP_ANALYSIS');

      const [document] = await prisma.$transaction([
        prisma.document.create({
          data: {
            userId: session.user.id,
            reportId,
            title: doc.title,
            type: documentType || 'GAP_ANALYSIS',
            content: doc as any,
          },
        }),
      ]);

      return NextResponse.json({ success: true, document, report: doc });
    }

    // 수동 문서 생성 (report 없이)
    if (!title) {
      return NextResponse.json({ error: '제목은 필수입니다' }, { status: 400 });
    }

    const docData: any = { title, type: documentType || 'GAP_ANALYSIS' };
    if (content) docData.content = content;

    const doc = await prisma.document.create({
      data: {
        userId: session.user.id,
        ...docData,
      },
    });

    return NextResponse.json({ success: true, document: doc });
  } catch (error) {
    console.error('Failed to create document:', error);
    return NextResponse.json({ error: '문서 생성 실패' }, { status: 500 });
  }
}

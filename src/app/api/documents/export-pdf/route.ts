import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { renderToBuffer } from '@react-pdf/renderer';
import { OperationStatementPDF } from '@/components/pdf/OperationStatementPDF';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const categories = await prisma.controlCategory.findMany({
      orderBy: { order: 'asc' },
      include: {
        items: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
          include: {
            userStatuses: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    const result = categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      items: cat.items.map(item => ({
        id: item.id,
        name: item.name,
        standard: item.standard,
        description: item.description,
        userStatus: item.userStatuses[0] || null,
      })),
    }));

    const totalItems = result.reduce((s, c) => s + c.items.length, 0);
    const implemented = result.reduce((s, c) =>
      s + c.items.filter(i => i.userStatus?.status === '이행' || i.userStatus?.status === '문서화').length, 0);
    const implRate = totalItems > 0 ? Math.round((implemented / totalItems) * 100) : 0;

    const pdfDoc = OperationStatementPDF({
      categories: result,
      userName: session.user.name || '사용자',
      userEmail: session.user.email || '',
      generatedAt: new Date().toLocaleDateString('ko-KR'),
      implRate,
    });

    const buffer = await renderToBuffer(pdfDoc as any);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="operation-statement.pdf"',
      },
    });
  } catch (error) {
    console.error('Failed to generate PDF:', error);
    return NextResponse.json({ error: 'PDF 생성 실패' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const totalItems = await prisma.complianceItem.count();
    const completedItems = await prisma.gapAnalysis.count({
      where: {
        userId,
        status: { in: ['Y', 'P'] },
      },
    });

    // Calculate ISMS-P progress (items in management/protection domains)
    const ismsTotal = await prisma.complianceItem.count({
      where: {
        domain: { in: ['관리체계', '보호대책'] },
      },
    });
    const ismsCompleted = await prisma.gapAnalysis.count({
      where: {
        userId,
        status: { in: ['Y', 'P'] },
        complianceItem: {
          domain: { in: ['관리체계', '보호대책'] },
        },
      },
    });

    const compliance = [
      {
        standard: 'ISMS-P',
        category: '정보보호 관리체계',
        progress: ismsTotal > 0 ? Math.round((ismsCompleted / ismsTotal) * 100) : 0,
        totalItems: ismsTotal,
        completedItems: ismsCompleted,
      },
      {
        standard: 'ISO 27001',
        category: '정보보호 경영시스템',
        progress: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0,
        totalItems,
        completedItems,
      },
    ];

    return NextResponse.json({ compliance });
  } catch (error) {
    console.error('[Compliance API Error]', error);
    return NextResponse.json(
      {
        compliance: [
          { standard: 'ISMS-P', category: '정보보호 관리체계', progress: 0, totalItems: 0, completedItems: 0 },
          { standard: 'ISO 27001', category: '정보보호 경영시스템', progress: 0, totalItems: 0, completedItems: 0 },
        ],
      },
      { status: 200 }
    );
  }
}

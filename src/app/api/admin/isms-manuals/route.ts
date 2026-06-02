import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

// Status mapping for filtering (DB status: Y/P/N/NA)
const STATUS_MAP = {
  Y: 'Y',
  P: 'P',
  N: 'N',
  NA: 'NA',
} as const;

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    const yearParam = searchParams.get('year') || '2026';
    const userIdParam = searchParams.get('userId') || '';
    const domainParam = searchParams.get('domain') || '';

    // Build filter conditions
    const where: Record<string, unknown> = {};

    if (statusParam) {
      where.status = STATUS_MAP[statusParam as keyof typeof STATUS_MAP];
    }

    if (yearParam !== '2026') {
      where.year = parseInt(yearParam, 10);
    }

    if (userIdParam) {
      where.userId = userIdParam;
    }

    // For domain filter, we need to join with ISMSControl and match its domain/area
    const includeComplianceItem = {
      select: {
        code: true,
        title: true,
        domain: true,
        area: true,
      },
    };

    // If domain filter is provided, we need to handle the join differently
    let gapAnalyses;
    if (domainParam) {
      // Filter by control code prefix or exact match on domain/area
      where.complianceItemId = {
        OR: [
          { code: domainParam },
          { code: { startsWith: domainParam.replace('.', '') } },
        ],
      };
    }

    gapAnalyses = await prisma.gapAnalysis.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        complianceItem: includeComplianceItem,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            company: true,
          },
        },
      },
    });

    // Calculate stats
    const total = gapAnalyses.length;
    const stats = {
      total,
      Y: gapAnalyses.filter((g) => g.status === 'Y').length,
      P: gapAnalyses.filter((g) => g.status === 'P').length,
      N: gapAnalyses.filter((g) => g.status === 'N').length,
      NA: gapAnalyses.filter((g) => g.status === 'NA' || !g.status).length,
    };

    // Format response records
    const records = gapAnalyses.map((ga) => ({
      id: ga.id,
      userId: ga.userId,
      userName: ga.user.name || '-',
      userEmail: ga.user.email || '-',
      year: ga.year,
      status: ga.status || 'NA',
      operationDetail: ga.operationDetail,
      relatedDocs: ga.relatedDocs,
      evidenceRecords: ga.evidenceRecords,
      controlCode: ga.complianceItem.code,
      controlTitle: ga.complianceItem.title,
      controlDomain: ga.complianceItem.domain || '-',
      controlArea: ga.complianceItem.area || '-',
      createdAt: ga.createdAt,
      updatedAt: ga.updatedAt,
    }));

    return NextResponse.json({ records, total, stats });
  } catch (error) {
    console.error('[Admin ISMS Manuals Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

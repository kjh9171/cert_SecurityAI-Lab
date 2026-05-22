import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ stats: null }, { status: 200 });
  }

  try {
    const userId = session.user.id;

    const result = await prisma.$queryRawUnsafe(`
      SELECT 
        COUNT(*)::int as total_assets,
        COALESCE(ROUND(AVG(sh.score)::numeric, 0), 0)::int as average_score,
        COALESCE(SUM(sh.critical), 0)::int as critical_issues,
        COALESCE(SUM(sh.high), 0)::int as high_issues,
        COALESCE(SUM(sh.medium), 0)::int as medium_issues,
        COALESCE(SUM(sh.low), 0)::int as low_issues,
        COUNT(CASE WHEN sh.id IS NOT NULL THEN 1 END)::int as total_scans
      FROM "Asset" a
      LEFT JOIN "ScanHistory" sh ON a.id = sh."assetId" AND sh."status" = 'COMPLETED'
      WHERE a."userId" = ${userId}
    `) as Record<string, unknown>[];

    if (!result || result.length === 0) {
      return NextResponse.json({ stats: null });
    }

    const row = result[0];
    
    return NextResponse.json({
      stats: {
        total_assets: Number(row.total_assets || 0),
        total_scans: Number(row.total_scans || 0),
        average_score: Number(row.average_score || 0),
        critical_issues: Number(row.critical_issues || 0),
        high_issues: Number(row.high_issues || 0),
        medium_issues: Number(row.medium_issues || 0),
        low_issues: Number(row.low_issues || 0),
      }
    });
  } catch (error) {
    console.error('[Dashboard Stats Error]', error);
    return NextResponse.json(
      { error: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

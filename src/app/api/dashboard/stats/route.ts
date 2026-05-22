import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const userId = process.env.USER_ID_FOR_DASHBOARD || 'default';
    
    const stats = await prisma.$queryRaw`
      SELECT 
        COUNT(*) as total_assets,
        COALESCE(SUM(CASE WHEN latestScan.score IS NOT NULL THEN latestScan.score ELSE NULL END), 0) as average_score,
        COALESCE(SUM(CASE WHEN latestScan.critical > 0 THEN 1 ELSE 0 END), 0) as critical_issues,
        COALESCE(SUM(CASE WHEN latestScan.high > 0 THEN 1 ELSE 0 END), 0) as high_issues,
        COALESCE(SUM(CASE WHEN latestScan.medium > 0 THEN 1 ELSE 0 END), 0) as medium_issues,
        COALESCE(SUM(CASE WHEN latestScan.low > 0 THEN 1 ELSE 0 END), 0) as low_issues
      FROM "Asset" a
      LEFT JOIN "ScanHistory" sh ON a.id = sh.assetId AND sh.status = 'COMPLETED'
      WHERE a.userId = ${userId}
    `;

    return NextResponse.json({ stats });
  } catch (error) {
    console.error('[Dashboard Stats Error]', error);
    return NextResponse.json(
      { error: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

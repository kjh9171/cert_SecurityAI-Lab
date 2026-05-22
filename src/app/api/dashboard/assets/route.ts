import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { AssetTimeline } from '@/types/dashboard';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    
    // Fetch active assets with real latest scan data
    const assetsWithScans = await prisma.$queryRaw`
      SELECT 
        a.id,
        a.name,
        a.type,
        a.address,
        sh.score,
        sh.critical,
        sh.high,
        sh.medium,
        sh.low,
        sh."createdAt" as "scanTimestamp"
      FROM "Asset" a
      LEFT JOIN "ScanHistory" sh ON a.id = sh."assetId" AND sh."status" = 'COMPLETED'
      WHERE a."userId" = ${userId}::text
      ORDER BY a."updatedAt" DESC
    `;

    // Convert to AssetTimeline format with real scan data
    const assetsWithTimeline: AssetTimeline[] = (assetsWithScans as Array<Record<string, unknown>>).map((asset: Record<string, unknown>) => ({
      id: asset.id as string,
      name: asset.name as string,
      type: asset.type as string,
      address: asset.address as string,
      latestScan: {
        timestamp: asset.scanTimestamp ? (asset.scanTimestamp as string) : new Date().toISOString(),
        score: Number(asset.score ?? 0),
        critical: Number(asset.critical || 0),
        high: Number(asset.high || 0),
        medium: Number(asset.medium || 0),
        low: Number(asset.low || 0),
      },
      scripts: [],
    }));

    return NextResponse.json({ 
      assets: assetsWithTimeline,
      count: assetsWithTimeline.length 
    });
  } catch (error) {
    console.error('[Dashboard Assets API Error]', error);
    return NextResponse.json(
      { message: '자산 데이터를 불러올 수 없습니다.' },
      { status: 500 }
    );
  }
}

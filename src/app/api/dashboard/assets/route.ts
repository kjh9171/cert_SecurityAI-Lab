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

    // Fetch active assets with latest scan data from ScanUpload
    const assetsWithScans = await prisma.$queryRaw`
      SELECT 
        a.id,
        a.name,
        a.type,
        a.address,
        a.os,
        su.score,
        su.critical,
        su.high,
        su.medium,
        su.low,
        su."createdAt" as "scanTimestamp"
      FROM "Asset" a
      LEFT JOIN LATERAL (
        SELECT score, critical, high, medium, low, "createdAt"
        FROM "scan_uploads" su2
        WHERE su2."assetId" = a.id
          AND su2."userId" = ${userId}::text
          AND su2.status = 'analyzed'
        ORDER BY su2."createdAt" DESC
        LIMIT 1
      ) su ON true
      WHERE a."userId" = ${userId}::text
      ORDER BY a."updatedAt" DESC
    `;

    // Convert to AssetTimeline format
    const assetsWithTimeline: AssetTimeline[] = (assetsWithScans as Array<Record<string, unknown>>).map((asset: Record<string, unknown>) => ({
      id: asset.id as string,
      name: asset.name as string,
      type: asset.type as string,
      address: asset.address as string,
      os: asset.os as string | undefined,
      latestScan: asset.score !== null ? {
        timestamp: asset.scanTimestamp ? (asset.scanTimestamp as string) : new Date().toISOString(),
        score: Number(asset.score ?? 0),
        critical: Number(asset.critical || 0),
        high: Number(asset.high || 0),
        medium: Number(asset.medium || 0),
        low: Number(asset.low || 0),
      } : undefined,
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

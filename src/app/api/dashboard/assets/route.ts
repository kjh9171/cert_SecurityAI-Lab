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

  const userId = session.user.id;
  const assets = await prisma.asset.findMany({
    where: { userId, status: 'active' },
    include: {
      scanUploads: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      scanScripts: {
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const assetsWithTimeline: AssetTimeline[] = assets.map(asset => {
    const latestScan = asset.scanUploads[0];
    const scripts = asset.scanScripts;
    return {
      id: asset.id,
      name: asset.name,
      type: asset.type,
      address: asset.address,
      latestScan: latestScan ? {
        timestamp: latestScan.createdAt.toISOString(),
        score: latestScan.score || 0,
        critical: latestScan.critical,
        high: latestScan.high,
        medium: latestScan.medium,
        low: latestScan.low,
      } : undefined,
      scripts: scripts.map(script => ({
        id: script.id,
        assetType: script.assetType,
        version: script.version,
        fileName: script.fileName,
        downloaded: script.downloaded,
        createdAt: script.createdAt.toISOString(),
      }))
    };
  });

  return NextResponse.json({ assets: assetsWithTimeline });
}
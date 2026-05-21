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
    
    // Fetch active assets with optional timeline data
    const assets = await prisma.asset.findMany({
      where: { userId, status: 'active' },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {},
      },
    });

    // Convert to AssetTimeline format with mock latest scan data
    const assetsWithTimeline: AssetTimeline[] = assets.map(asset => ({
      id: asset.id,
      name: asset.name,
      type: asset.type,
      address: asset.address,
      latestScan: {
        timestamp: new Date().toISOString(),
        score: 85, // Mock - will be replaced with real scan data
        critical: 0,
        high: 2,
        medium: 5,
        low: 10,
      },
      scripts: [],
    }));

    return NextResponse.json({ 
      assets: assetsWithTimeline,
      count: assets.length 
    });
  } catch (error) {
    console.error('[Dashboard Assets API Error]', error);
    return NextResponse.json(
      { message: '자산 데이터를 불러올 수 없습니다.' },
      { status: 500 }
    );
  }
}

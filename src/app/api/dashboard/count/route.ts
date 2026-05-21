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

    // Count different metrics
    const [totalAssets, activeAssets, totalScans] = await Promise.all([
      prisma.asset.count({ where: { userId } }),
      prisma.asset.count({ where: { userId, status: 'active' } }),
      prisma.scanUpload.count({ where: { userId } }),
    ]);

    return NextResponse.json({
      total_assets: totalAssets,
      active_assets: activeAssets,
      total_scans: totalScans,
    });
  } catch (error) {
    console.error('[Dashboard Count API Error]', error);
    return NextResponse.json(
      { message: '데이터 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

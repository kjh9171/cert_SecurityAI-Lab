import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    // Get statistics by domain
    const domainStats = await prisma.complianceItem.groupBy({
      by: ['domain'],
      _count: { id: true },
    });

    // Get statistics by area for each domain
    const areaStats = await prisma.complianceItem.groupBy({
      by: ['domain', 'area'],
      _count: { id: true },
    });

    // Total count
    const totalCount = await prisma.complianceItem.count();

    return NextResponse.json({
      domainStats,
      areaStats,
      totalCount,
    });
  } catch (error) {
    return NextResponse.json({ 
      message: '통계 정보를 가져오는 중 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const month = new Date().getMonth();
    const year = new Date().getFullYear();
    
    const monthlyScores = await prisma.scanUpload.findMany({
      where: {
        userId: session.user.id,
        createdAt: {
          gte: new Date(`${year}-${month}-01`),
          lt: new Date(`${year}-${month + 1}-01`),
        },
      },
      select: { score: true },
    });

    const averageScore = monthlyScores.length > 0 
      ? monthlyScores.reduce((sum, item) => sum + item.score, 0) / monthlyScores.length
      : 100;

    return NextResponse.json({
      month,
      year,
      count: monthlyScores.length,
      averageScore,
    });
  } catch (error) {
    console.error('[Dashboard Stats API Error]', error);
    return NextResponse.json(
      { message: '데이터 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

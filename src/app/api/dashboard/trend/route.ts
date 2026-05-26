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

    // Generate last 6 months
    const now = new Date();
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    // Query ScanUpload records grouped by month
    const trend = await Promise.all(
      months.map(async (month) => {
        const [yearStr, monthStr] = month.split('-');
        const startDate = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
        const endDate = new Date(parseInt(yearStr), parseInt(monthStr), 0, 23, 59, 59, 999);

        const agg = await prisma.scanUpload.aggregate({
          where: {
            userId,
            createdAt: { gte: startDate, lte: endDate },
          },
          _sum: { critical: true, high: true, medium: true, low: true },
        });

        // Also count vulnerabilities created in this month
        const vulnCounts = await prisma.vulnerability.count({
          where: {
            createdAt: { gte: startDate, lte: endDate },
          },
        });

        return {
          month,
          critical: (agg._sum.critical ?? 0),
          high: (agg._sum.high ?? 0),
          medium: (agg._sum.medium ?? 0),
          low: (agg._sum.low ?? 0),
        };
      })
    );

    return NextResponse.json({ trend });
  } catch (error) {
    console.error('[Trend API Error]', error);
    return NextResponse.json({ trend: [] }, { status: 500 });
  }
}

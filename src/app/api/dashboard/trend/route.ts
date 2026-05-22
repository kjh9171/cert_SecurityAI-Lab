import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    // Generate last 6 months of trend data
    // In production, this would query ScanUpload / Vulnerability tables grouped by month
    const now = new Date();
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    // TODO: Query actual database for real trend data
    // For now, return empty trend data - dashboard will show empty state
    const trend = months.map((month) => ({
      month,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    }));

    return NextResponse.json({ trend });
  } catch (error) {
    console.error('[Trend API Error]', error);
    return NextResponse.json({ trend: [] }, { status: 500 });
  }
}

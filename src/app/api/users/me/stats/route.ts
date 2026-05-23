import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { getUsageStats } from '@/lib/plan-guard';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  try {
    const usage = await getUsageStats(session.user.id);
    if (!usage) {
      return NextResponse.json({ message: '사용자 없음' }, { status: 404 });
    }
    return NextResponse.json({ usage });
  } catch (error) {
    console.error('[Usage Stats Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

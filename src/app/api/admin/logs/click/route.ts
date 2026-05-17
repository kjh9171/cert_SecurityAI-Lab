import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session?.user?.role) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { logId, logType, action } = body;

    if (!logId || !action) {
      return NextResponse.json({ error: '로그 ID와 행동이 필요' }, { status: 400 });
    }

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || '';

    await logActivity({
      userId: session.user.id,
      userName: session.user.name || undefined,
      userEmail: session.user.email || undefined,
      actionType: `LOG_${action.toUpperCase()}`,
      targetResource: logType || 'LOG_ENTRY',
      targetId: logId,
      ipAddress,
      userAgent,
      method: 'CLICK',
      statusCode: 200,
      metadata: {
        logId,
        logType,
        action,
        timestamp: new Date().toISOString(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Log click recording failed:', error);
    return NextResponse.json({ error: '로그 클릭 기록 실패' }, { status: 500 });
  }
}
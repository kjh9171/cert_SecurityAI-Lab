import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { sendSuspiciousActivityAlert } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { level, category, message, userName, ipAddress } = body;

    const success = await sendSuspiciousActivityAlert(
      `[${level}] ${category}`,
      message,
      userName || undefined,
      ipAddress || undefined,
      `관리자(${session.user.name})가 수동 전송`
    );

    if (success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: '텔레그램 전송 실패 (토큰 설정 확인)' }, { status: 500 });
    }
  } catch (error) {
    console.error('Failed to send alert:', error);
    return NextResponse.json({ error: '알림 전송 실패' }, { status: 500 });
  }
}

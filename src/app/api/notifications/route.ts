import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getNotifications, markAllAsRead, getUnreadCount } from '@/lib/notifications';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 200 });
    }

    // Logic only runs if authenticated user is present
    const [notifications, unreadCount] = await Promise.all([
      getNotifications(session.user.id, 20),
      getUnreadCount(session.user.id),
    ]);
    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error('[Notifications GET Error]', error);
    // Always return empty/safe state on error for public consumption
    return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 200 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  try {
    const { action, notificationId } = await req.json();

    if (action === 'read-all') {
      await markAllAsRead(session.user.id);
      return NextResponse.json({ success: true });
    }

    if (action === 'read' && notificationId) {
      const { markAsRead } = await import('@/lib/notifications');
      await markAsRead(notificationId, session.user.id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ message: '잘못된 요청' }, { status: 400 });
  } catch (error) {
    console.error('[Notifications PATCH Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

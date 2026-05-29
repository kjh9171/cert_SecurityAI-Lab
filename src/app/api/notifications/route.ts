import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getNotifications, markAllAsRead, getUnreadCount } from '@/lib/notifications';

type UserPlan = 'FREE' | 'PRO' | 'ENTERPRISE';
type UserRole = 'USER' | 'ADMIN';
type NotificationType = 'welcome' | 'diagnostic_done' | 'spec_submitted' | 'spec_approved' | 'spec_rejected' | 'payment_success' | 'payment_expiring' | 'system' | 'upgrade_request' | 'payment_complete_admin' | 'enterprise_feature_available' | 'plan_upgrade_reminder' | 'security_alert';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 200 });
    }

    // URL 파라미터에서 플랜 및 역할 필터링 정보 가져오기
    const { searchParams } = new URL(request.url);
    const plan = searchParams.get('plan') as UserPlan | null;
    const role = searchParams.get('role') as UserRole | null;

    // Logic only runs if authenticated user is present
    const [notifications, unreadCount] = await Promise.all([
      getNotifications(session.user.id, 20, plan || undefined, role || undefined),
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
    const { action, notificationId, plan, role } = await req.json();

    if (action === 'read-all') {
      await markAllAsRead(session.user.id);
      return NextResponse.json({ success: true });
    }

    if (action === 'read' && notificationId) {
      const { markAsRead } = await import('@/lib/notifications');
      await markAsRead(notificationId, session.user.id);
      return NextResponse.json({ success: true });
    }

    if (action === 'filter-by-plan' && plan) {
      const { getNotifications } = await import('@/lib/notifications');
      const notifications = await getNotifications(session.user.id, 20, plan as UserPlan, undefined);
      return NextResponse.json({ notifications });
    }

    if (action === 'filter-by-role' && role) {
      const { getNotifications } = await import('@/lib/notifications');
      const notifications = await getNotifications(session.user.id, 20, undefined, role as UserRole);
      return NextResponse.json({ notifications });
    }

    return NextResponse.json({ message: '잘못된 요청' }, { status: 400 });
  } catch (error) {
    console.error('[Notifications PATCH Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한 필요' }, { status: 403 });
  }

  try {
    const { type, title, message, link, plan, role, priority, userIds } = await req.json();

    if (!type || !title || !message) {
      return NextResponse.json({ message: '필수 필드가 누락되었습니다' }, { status: 400 });
    }

    if (userIds && Array.isArray(userIds)) {
      // 특정 사용자들에게 알림 전송 (관리자 기능)
      const { createConditionalNotifications } = await import('@/lib/notifications');
      const notifications = await createConditionalNotifications({
        userIds,
        type: type as NotificationType,
        title,
        message,
        link,
        priority,
        requiredPlan: plan as UserPlan,
        requiredRole: role as UserRole,
      });
      return NextResponse.json({ success: true, notifications: notifications.length });
    } else {
      // 현재 사용자에게 알림 생성
      const { createNotification } = await import('@/lib/notifications');
      const notification = await createNotification({
        userId: session.user.id,
        type: type as NotificationType,
        title,
        message,
        link,
        plan: plan as UserPlan,
        role: role as UserRole,
        priority,
      });
      return NextResponse.json({ success: true, notificationId: notification.id });
    }
  } catch (error) {
    console.error('[Notifications POST Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

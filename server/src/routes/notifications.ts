import { Hono } from 'hono';
import { requireSession } from '../middleware/auth.js';
import {
  createConditionalNotifications,
  createNotification,
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
} from '../lib/notifications.js';

type UserPlan = 'FREE' | 'PRO' | 'ENTERPRISE';
type UserRole = 'USER' | 'ADMIN';
type NotificationType = 'welcome' | 'diagnostic_done' | 'spec_submitted' | 'spec_approved' | 'spec_rejected' | 'payment_success' | 'payment_expiring' | 'system' | 'upgrade_request' | 'payment_complete_admin' | 'enterprise_feature_available' | 'plan_upgrade_reminder' | 'security_alert';

const notifications = new Hono();

notifications.use('*', requireSession);

notifications.get('/', async (c) => {
  const user = c.get('user');

  try {
    const plan = c.req.query('plan') as UserPlan | undefined;
    const role = c.req.query('role') as UserRole | undefined;

    let [items, unreadCount] = await Promise.all([
      getNotifications(user.id, 20, plan || undefined, role || undefined),
      getUnreadCount(user.id),
    ]);

    // 알림이 전혀 없으면 환영 알림 자동 생성
    if (items.length === 0) {
      await createNotification({
        userId: user.id,
        type: 'welcome',
        title: '👋 CERT SecurityAI Lab에 오신 것을 환영합니다',
        message: '첫 진단을 시작하려면 자산을 등록하고 진단 스크립트를 실행해보세요.',
        link: '/assets',
        priority: 'medium',
      });
      // 다시 조회
      [items, unreadCount] = await Promise.all([
        getNotifications(user.id, 20, plan || undefined, role || undefined),
        getUnreadCount(user.id),
      ]);
    }

    // Prisma isRead 필드를 프론트엔드 기대 필드 read로 매핑
    const mapped = items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      read: n.isRead,
      createdAt: n.createdAt,
      priority: n.priority,
      link: n.link,
    }));

    return c.json({ notifications: mapped, unreadCount });
  } catch (error) {
    console.error('[Notifications GET Error]', error);
    // Always return empty/safe state on error for public consumption
    return c.json({ notifications: [], unreadCount: 0 });
  }
});

notifications.patch('/', async (c) => {
  const user = c.get('user');

  try {
    const { action, notificationId, plan, role } = await c.req.json().catch(() => ({}));

    if (action === 'read-all') {
      await markAllAsRead(user.id);
      return c.json({ success: true });
    }

    if (action === 'read' && notificationId) {
      await markAsRead(notificationId, user.id);
      return c.json({ success: true });
    }

    if (action === 'filter-by-plan' && plan) {
      const filtered = await getNotifications(user.id, 20, plan as UserPlan, undefined);
      return c.json({ notifications: filtered });
    }

    if (action === 'filter-by-role' && role) {
      const filtered = await getNotifications(user.id, 20, undefined, role as UserRole);
      return c.json({ notifications: filtered });
    }

    return c.json({ message: '잘못된 요청' }, 400);
  } catch (error) {
    console.error('[Notifications PATCH Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

notifications.post('/', async (c) => {
  const user = c.get('user');

  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한 필요' }, 403);
  }

  try {
    const { type, title, message, link, plan, role, priority, userIds } = await c.req.json().catch(() => ({}));

    if (!type || !title || !message) {
      return c.json({ message: '필수 필드가 누락되었습니다' }, 400);
    }

    if (userIds && Array.isArray(userIds)) {
      // 특정 사용자들에게 알림 전송 (관리자 기능)
      const created = await createConditionalNotifications({
        userIds,
        type: type as NotificationType,
        title,
        message,
        link,
        priority,
        requiredPlan: plan as UserPlan,
        requiredRole: role as UserRole,
      });
      return c.json({ success: true, notifications: created.length });
    } else {
      // 현재 사용자에게 알림 생성
      const notification = await createNotification({
        userId: user.id,
        type: type as NotificationType,
        title,
        message,
        link,
        plan: plan as UserPlan,
        role: role as UserRole,
        priority,
      });
      return c.json({ success: true, notificationId: notification.id });
    }
  } catch (error) {
    console.error('[Notifications POST Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

export default notifications;

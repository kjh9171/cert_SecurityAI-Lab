import prisma from '@/lib/prisma';

type NotificationType = 'welcome' | 'diagnostic_done' | 'spec_submitted' | 'spec_approved' | 'spec_rejected' | 'payment_success' | 'payment_expiring' | 'system' | 'upgrade_request' | 'payment_complete_admin' | 'enterprise_feature_available' | 'plan_upgrade_reminder' | 'security_alert';

type UserPlan = 'FREE' | 'PRO' | 'ENTERPRISE';
type UserRole = 'USER' | 'ADMIN';

export async function createNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  priority?: 'low' | 'medium' | 'high';
  plan?: UserPlan;
  role?: UserRole;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link,
      priority: params.priority || 'medium',
      plan: params.plan,
      role: params.role,
    },
  });
}

export async function notifyDiagnosticComplete(userId: string, diagnosticId: string, assetName: string) {
  return createNotification({
    userId,
    type: 'diagnostic_done',
    title: '🔍 진단 분석 완료',
    message: `${assetName}에 대한 보안 진단 분석이 완료되었습니다. 결과를 확인해보세요.`,
    link: `/dashboard/diagnostics/${diagnosticId}`,
    priority: 'high',
  });
}

export async function notifySpecSubmitted(userId: string, controlId: string, controlName: string) {
  return createNotification({
    userId,
    type: 'spec_submitted',
    title: '📋 운영명세서 검토 요청',
    message: `${controlName} 항목의 검토 요청이 관리자에게 전송되었습니다.`,
    link: `/dashboard/isms-specs/${controlId}/edit`,
  });
}

export async function notifySpecApproved(userId: string, controlId: string, controlName: string) {
  return createNotification({
    userId,
    type: 'spec_approved',
    title: '✅ 운영명세서 승인',
    message: `${controlName} 항목이 관리자에 의해 승인되었습니다.`,
    link: `/dashboard/isms-specs/${controlId}/edit`,
  });
}

export async function notifySpecRejected(userId: string, controlId: string, controlName: string, reason: string) {
  return createNotification({
    userId,
    type: 'spec_rejected',
    title: '❌ 운영명세서 반려',
    message: `${controlName} 항목이 반려되었습니다. 사유: ${reason}`,
    link: `/dashboard/isms-specs/${controlId}/edit`,
  });
}

export async function notifyPaymentSuccess(userId: string, plan: string) {
  return createNotification({
    userId,
    type: 'payment_success',
    title: '🎉 결제 완료',
    message: `${plan === 'pro' ? 'Pro' : 'Enterprise'} 플랜 결제가 완료되었습니다. 모든 프리미엄 기능을 이용하세요.`,
    link: '/dashboard',
  });
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({
    where: { userId, isRead: false },
  });
}

export async function getNotifications(userId: string, limit = 20, plan?: UserPlan, role?: UserRole) {
  const whereClause: { userId: string; OR?: Array<{ plan?: string | null; role?: string | null }> } = { userId };
  
  // 플랜 필터링 (해당 플랜 알림만)
  if (plan) {
    whereClause.OR = [
      { plan: null }, // 플랜이 지정되지 않은 알림 (모두에게 보이는 알림)
      { plan: plan }  // 해당 플랜 알림
    ];
  }
  
  // 역할 필터링 (해당 역할 알림만)
  if (role) {
    if (!whereClause.OR) {
      whereClause.OR = [];
    }
    whereClause.OR.push(
      { role: null }, // 역할이 지정되지 않은 알림 (모두에게 보이는 알림)
      { role: role }  // 해당 역할 알림
    );
  }
  
  return prisma.notification.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true },
  });
}

export async function markAllAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}

export async function notifyGapDetected(userId: string, controlCode: string, controlTitle: string, vulnCount: number) {
  return createNotification({
    userId,
    type: 'system',
    title: '📊 갭분석 결과',
    message: `${controlCode} ${controlTitle} 항목에서 ${vulnCount}건의 취약점이 발견되었습니다. 운영명세서를 작성해주세요.`,
    link: `/dashboard/isms-specs/${controlCode}/edit`,
  });
}

export async function notifySpecSubmittedToAdmin(userId: string, userName: string, controlCode: string, controlTitle: string) {
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
  for (const admin of admins) {
    await createNotification({
      userId: admin.id,
      type: 'spec_submitted',
      title: '📋 운영명세서 검토 요청',
      message: `${userName}님이 ${controlCode} ${controlTitle} 항목의 검토를 요청했습니다.`,
      link: `/admin/isms-specs`,
    });
  }
}

// ============================================================
// 관리자에게 플랜 업그레이드 요청 알림 전송
// 사용자가 결제 버튼 클릭 시 모든 관리자에게 알림
// ============================================================
export async function notifyAdminUpgradeRequest(
  userName: string,
  userEmail: string,
  plan: string
): Promise<void> {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true },
  });
  const planLabel = plan === 'PRO' ? 'Pro' : 'Enterprise';
  for (const admin of admins) {
    await createNotification({
      userId: admin.id,
      type: 'upgrade_request',
      title: '💳 플랜 업그레이드 요청',
      message: `${userName}(${userEmail})님이 ${planLabel} 플랜 업그레이드를 요청했습니다. 관리자 대시보드에서 승인해주세요.`,
      link: '/admin',
    });
  }
}

// ============================================================
// 관리자에게 결제 완료 알림 전송 (웹훅 수신 시점)
// ============================================================
export async function notifyAdminPaymentComplete(
  userId: string,
  userName: string,
  plan: string,
  amount: number
): Promise<void> {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true },
  });
  const planLabel = plan === 'PRO' ? 'Pro' : 'Enterprise';
  for (const admin of admins) {
    await createNotification({
      userId: admin.id,
      type: 'payment_complete_admin',
      title: '✅ 결제 완료 알림',
      message: `${userName} 회원이 ${planLabel} 플랜 결제를 완료했습니다. (금액: $${amount})`,
      link: '/admin',
      priority: 'high',
      role: 'ADMIN',
    });
  }
}

// ============================================================
// 사용자별 플랜 기반 알림 생성 함수
// ============================================================

export async function createPlanSpecificNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  plan: UserPlan;
  priority?: 'low' | 'medium' | 'high';
}) {
  return createNotification({
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    link: params.link,
    plan: params.plan,
    priority: params.priority || 'medium',
  });
}

export async function notifyEnterpriseFeatureAvailable(userId: string, featureName: string) {
  return createPlanSpecificNotification({
    userId,
    type: 'enterprise_feature_available',
    title: '🚀 엔터프라이즈 기능 이용 가능',
    message: `${featureName} 기능이 이제 엔터프라이즈 플랜에서 이용 가능합니다. 새로운 기능을 체험해보세요.`,
    link: '/dashboard',
    plan: 'ENTERPRISE',
    priority: 'high',
  });
}

export async function notifyPlanUpgradeReminder(userId: string, currentPlan: UserPlan, targetPlan: UserPlan) {
  const planLabels = {
    FREE: '프리미엄',
    PRO: '프로',
    ENTERPRISE: '엔터프라이즈'
  };
  
  return createPlanSpecificNotification({
    userId,
    type: 'plan_upgrade_reminder',
    title: '📈 플랜 업그레이드 권장',
    message: `${planLabels[currentPlan]} 플랜에서 ${planLabels[targetPlan]} 플랜으로 업그레이드하여 더 많은 기능을 이용해보세요.`,
    link: '/pricing',
    plan: currentPlan,
    priority: 'medium',
  });
}

export async function notifySecurityAlert(userId: string, alertType: string, description: string) {
  return createNotification({
    userId,
    type: 'security_alert',
    title: `⚠️ 보안 알림: ${alertType}`,
    message: description,
    link: '/dashboard',
    priority: 'high',
  });
}

// ============================================================
// 사용자의 플랜 및 역할에 따른 필터링된 알림 생성
// ============================================================

export async function createConditionalNotifications(params: {
  userIds: string[];
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  priority?: 'low' | 'medium' | 'high';
  requiredPlan?: UserPlan;
  requiredRole?: UserRole;
}) {
  const notifications = [];
  
  for (const userId of params.userIds) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true, role: true }
    });
    
    if (!user) continue;
    
    // 플랜 조건 확인
    if (params.requiredPlan && user.plan !== params.requiredPlan) {
      continue;
    }
    
    // 역할 조건 확인
    if (params.requiredRole && user.role !== params.requiredRole) {
      continue;
    }
    
    const notification = await createNotification({
      userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link,
      priority: params.priority || 'medium',
    });
    
    notifications.push(notification);
  }
  
  return notifications;
}

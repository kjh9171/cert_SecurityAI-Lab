import prisma from '@/lib/prisma';

type NotificationType = 'welcome' | 'diagnostic_done' | 'spec_submitted' | 'spec_approved' | 'spec_rejected' | 'payment_success' | 'payment_expiring' | 'system';

export async function createNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link,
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

export async function getNotifications(userId: string, limit = 20) {
  return prisma.notification.findMany({
    where: { userId },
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

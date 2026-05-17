/**
 * 활동 로그 기록 유틸리티
 * 모든 CRUD 작업을 로깅하여 감사 추적 제공
 */

import { prisma } from '@/lib/prisma';

interface ActivityLogInput {
  userId: string;
  userName?: string;
  userEmail?: string;
  actionType: string;
  targetResource?: string;
  targetId?: string;
  ipAddress?: string;
  userAgent?: string;
  method?: string;
  statusCode?: number;
  metadata?: Record<string, any>;
}

export async function logActivity(input: ActivityLogInput) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId,
        userName: input.userName,
        userEmail: input.userEmail,
        actionType: input.actionType,
        targetResource: input.targetResource,
        targetId: input.targetId,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        method: input.method,
        statusCode: input.statusCode,
        metadata: input.metadata || {},
      },
    });
  } catch (error) {
    console.error('Activity log error:', error);
  }
}

export async function getUserActivityLogs(
  userId: string,
  options?: { limit?: number; offset?: number; actionType?: string }
) {
  return prisma.activityLog.findMany({
    where: {
      userId,
      ...(options?.actionType ? { actionType: options.actionType } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: options?.limit || 50,
    skip: options?.offset || 0,
  });
}

export async function getRecentActivities(options?: { limit?: number; userId?: string }) {
  return prisma.activityLog.findMany({
    where: options?.userId ? { userId: options.userId } : {},
    orderBy: { createdAt: 'desc' },
    take: options?.limit || 100,
    include: {
      user: {
        select: {
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });
}

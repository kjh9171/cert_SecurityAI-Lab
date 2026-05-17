/**
 * 활동 로그 기록 유틸리티
 * 모든 CRUD 작업 및 사용자 상호작용을 로깅하여 감사 추적 제공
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

export async function logActivity(input: ActivityLogInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId,
        userName: input.userName || null,
        userEmail: input.userEmail || null,
        actionType: input.actionType,
        targetResource: input.targetResource || null,
        targetId: input.targetId || null,
        ipAddress: input.ipAddress || null,
        userAgent: input.userAgent || null,
        method: input.method || null,
        statusCode: input.statusCode || 200,
        metadata: input.metadata ? { ...input.metadata, recordedAt: new Date().toISOString() } : {},
      },
    });
  } catch (error) {
    console.error('Activity log error:', error);
    throw error; // 상용 환경에서는 에러를 숨길 수 있음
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

export async function getClickTrackingLogs(limit = 100): Promise<any[]> {
  return prisma.activityLog.findMany({
    where: {
      actionType: {
        startsWith: 'LOG_',
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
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

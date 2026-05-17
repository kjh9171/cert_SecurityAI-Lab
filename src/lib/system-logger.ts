/**
 * 시스템 레벨 로그 기록 유틸리티
 * 서버사이드 이벤트, API 호출, 페이지 로딩 등 시스템 이벤트를 기록
 */

import { prisma } from '@/lib/prisma';

interface SystemLogInput {
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  category: string; // SYSTEM, AUTH, PAYMENT, DIAGNOSE, ADMIN, USER_ACTION 등
  message: string;
  userId?: string;
  userName?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

export async function logSystem(input: SystemLogInput): Promise<void> {
  try {
    await prisma.systemLog.create({
      data: {
        level: input.level,
        category: input.category,
        message: input.message,
        userId: input.userId || null,
        userName: input.userName || null,
        ipAddress: input.ipAddress || null,
        userAgent: input.userAgent || null,
        metadata: input.metadata ? { ...input.metadata, recordedAt: new Date().toISOString() } : {},
      },
    });
  } catch (error) {
    console.error('System log error:', error);
  }
}

export async function getSystemLogs(options?: {
  limit?: number;
  offset?: number;
  category?: string;
  level?: string;
}): Promise<any[]> {
  const where: any = {};
  
  if (options?.category) where.category = options.category;
  if (options?.level) where.level = options.level;
  
  return prisma.systemLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: options?.limit || 100,
    skip: options?.offset || 0,
  });
}

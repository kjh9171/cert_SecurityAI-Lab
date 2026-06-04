import prisma from '@/lib/prisma';
import type { ActivityLog } from '@prisma/client';

export interface ILogRepository {
  findMany(where?: unknown, options?: unknown): Promise<ActivityLog[]>;
  count(where?: unknown): Promise<number>;
  groupBy(options: unknown): Promise<unknown>;
}

export interface ILogRepositoryImpl extends ILogRepository {}

export class LogRepositoryImpl implements ILogRepository {
  async findMany(where?: unknown, options?: unknown): Promise<ActivityLog[]> {
    return prisma.activityLog.findMany({ where, ...(options as Record<string, unknown>) } as any);
  }

  async count(where?: unknown): Promise<number> {
    return prisma.activityLog.count({ where } as any);
  }

  async groupBy(options: unknown): Promise<unknown> {
    return prisma.activityLog.groupBy(options as any) as any;
  }
}

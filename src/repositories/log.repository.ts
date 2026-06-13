import prisma from '@/lib/prisma';
import type { ActivityLog, Prisma } from '@prisma/client';

export interface ILogRepository {
  findMany(where?: Prisma.ActivityLogWhereInput, options?: { orderBy?: Prisma.ActivityLogOrderByWithRelationInput; take?: number }): Promise<ActivityLog[]>;
  count(where?: Prisma.ActivityLogWhereInput): Promise<number>;
  groupBy(options: Record<string, unknown>): Promise<Record<string, unknown>[]>;
}

export class LogRepositoryImpl implements ILogRepository {
  async findMany(where?: Prisma.ActivityLogWhereInput, options?: { orderBy?: Prisma.ActivityLogOrderByWithRelationInput; take?: number }): Promise<ActivityLog[]> {
    return prisma.activityLog.findMany({ where, ...options });
  }

  async count(where?: Prisma.ActivityLogWhereInput): Promise<number> {
    return prisma.activityLog.count({ where });
  }

  async groupBy(options: Record<string, unknown>): Promise<Record<string, unknown>[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return prisma.activityLog.groupBy(options as any);
  }
}

import prisma from '@/lib/prisma';
import type { ActivityLog } from '@prisma/client';

export interface IAnomalyRepository {
  findMany(where?: unknown): Promise<ActivityLog[]>;
  count(where?: unknown): Promise<number>;
}

export interface IAnomalyRepositoryImpl extends IAnomalyRepository {}

export class AnomalyRepositoryImpl implements IAnomalyRepository {
  async findMany(where?: unknown): Promise<ActivityLog[]> {
    return prisma.activityLog.findMany({ where } as any);
  }

  async count(where?: unknown): Promise<number> {
    return prisma.activityLog.count({ where } as any);
  }
}

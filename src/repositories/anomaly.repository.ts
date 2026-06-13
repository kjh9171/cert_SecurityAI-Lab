import prisma from '@/lib/prisma';
import type { ActivityLog, Prisma } from '@prisma/client';

export interface IAnomalyRepository {
  findMany(where?: Prisma.ActivityLogWhereInput): Promise<ActivityLog[]>;
  count(where?: Prisma.ActivityLogWhereInput): Promise<number>;
}

export class AnomalyRepositoryImpl implements IAnomalyRepository {
  async findMany(where?: Prisma.ActivityLogWhereInput): Promise<ActivityLog[]> {
    return prisma.activityLog.findMany({ where });
  }

  async count(where?: Prisma.ActivityLogWhereInput): Promise<number> {
    return prisma.activityLog.count({ where });
  }
}

import prisma from '@/lib/prisma';
import type { Report } from '@prisma/client';

export interface IReportRepository {
  findById(id: string): Promise<Report | null>;
  findMany(where?: unknown): Promise<Report[]>;
  count(where?: unknown): Promise<number>;
  create(data: unknown): Promise<Report>;
  update(id: string, data: unknown): Promise<Report | null>;
  deleteMany(where: unknown): Promise<number>;
}

export interface IReportRepositoryImpl extends IReportRepository {}

export class ReportRepositoryImpl implements IReportRepository {
  async findById(id: string): Promise<Report | null> {
    const result = await prisma.report.findUnique({ where: { id } });
    return result as Report | null;
  }

  async findMany(where?: unknown): Promise<Report[]> {
    return prisma.report.findMany({ where } as any);
  }

  async count(where?: unknown): Promise<number> {
    return prisma.report.count({ where } as any);
  }

  async create(data: unknown): Promise<Report> {
    const result = await prisma.report.create({ data } as any);
    return result as Report;
  }

  async update(id: string, data: unknown): Promise<Report | null> {
    const result = await prisma.report.update({ where: { id }, data } as any);
    return result as Report | null;
  }

  async deleteMany(where: unknown): Promise<number> {
    const result = await prisma.report.deleteMany({ where } as any);
    return result.count;
  }
}

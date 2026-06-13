import prisma from '@/lib/prisma';
import type { Report, Prisma } from '@prisma/client';

export interface IReportRepository {
  findById(id: string): Promise<Report | null>;
  findMany(where?: Prisma.ReportWhereInput): Promise<Report[]>;
  count(where?: Prisma.ReportWhereInput): Promise<number>;
  create(data: Prisma.ReportCreateInput): Promise<Report>;
  update(id: string, data: Prisma.ReportUpdateInput): Promise<Report | null>;
  deleteMany(where: Prisma.ReportWhereInput): Promise<number>;
}

export class ReportRepositoryImpl implements IReportRepository {
  async findById(id: string): Promise<Report | null> {
    const result = await prisma.report.findUnique({ where: { id } });
    return result as Report | null;
  }

  async findMany(where?: Prisma.ReportWhereInput): Promise<Report[]> {
    return prisma.report.findMany({ where });
  }

  async count(where?: Prisma.ReportWhereInput): Promise<number> {
    return prisma.report.count({ where });
  }

  async create(data: Prisma.ReportCreateInput): Promise<Report> {
    const result = await prisma.report.create({ data });
    return result as Report;
  }

  async update(id: string, data: Prisma.ReportUpdateInput): Promise<Report | null> {
    const result = await prisma.report.update({ where: { id }, data });
    return result as Report | null;
  }

  async deleteMany(where: Prisma.ReportWhereInput): Promise<number> {
    const result = await prisma.report.deleteMany({ where });
    return result.count;
  }
}

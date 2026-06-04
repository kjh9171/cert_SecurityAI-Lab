import prisma from '@/lib/prisma';
import type { ScanUpload } from '@prisma/client';

export interface IScanRepository {
  findById(id: string): Promise<ScanUpload | null>;
  findMany(where?: unknown): Promise<ScanUpload[]>;
  count(where?: unknown): Promise<number>;
  aggregate(options?: unknown): Promise<unknown>;
  create(data: unknown): Promise<ScanUpload>;
  update(id: string, data: unknown): Promise<ScanUpload | null>;
  deleteMany(where: unknown): Promise<number>;
}

export interface IScanRepositoryImpl extends IScanRepository {}

export class ScanRepositoryImpl implements IScanRepository {
  async findById(id: string): Promise<ScanUpload | null> {
    const result = await prisma.scanUpload.findUnique({ where: { id } });
    return result as ScanUpload | null;
  }

  async findMany(where?: unknown): Promise<ScanUpload[]> {
    return prisma.scanUpload.findMany({ where } as any);
  }

  async count(where?: unknown): Promise<number> {
    return prisma.scanUpload.count({ where } as any);
  }

  async aggregate(options?: unknown): Promise<unknown> {
    return prisma.scanUpload.aggregate(options as any) as any;
  }

  async create(data: unknown): Promise<ScanUpload> {
    const result = await prisma.scanUpload.create({ data } as any);
    return result as ScanUpload;
  }

  async update(id: string, data: unknown): Promise<ScanUpload | null> {
    const result = await prisma.scanUpload.update({ where: { id }, data } as any);
    return result as ScanUpload | null;
  }

  async deleteMany(where: unknown): Promise<number> {
    const result = await prisma.scanUpload.deleteMany({ where } as any);
    return result.count;
  }
}

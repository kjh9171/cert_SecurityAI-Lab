import prisma from '@/lib/prisma';
import type { ScanUpload, Prisma } from '@prisma/client';

export interface IScanRepository {
  findById(id: string): Promise<ScanUpload | null>;
  findMany(where?: Prisma.ScanUploadWhereInput): Promise<ScanUpload[]>;
  count(where?: Prisma.ScanUploadWhereInput): Promise<number>;
  aggregate(options: Prisma.ScanUploadAggregateArgs): Promise<Prisma.GetScanUploadAggregateType<Prisma.ScanUploadAggregateArgs>>;
  create(data: Prisma.ScanUploadCreateInput): Promise<ScanUpload>;
  update(id: string, data: Prisma.ScanUploadUpdateInput): Promise<ScanUpload | null>;
  deleteMany(where: Prisma.ScanUploadWhereInput): Promise<number>;
}

export class ScanRepositoryImpl implements IScanRepository {
  async findById(id: string): Promise<ScanUpload | null> {
    const result = await prisma.scanUpload.findUnique({ where: { id } });
    return result as ScanUpload | null;
  }

  async findMany(where?: Prisma.ScanUploadWhereInput): Promise<ScanUpload[]> {
    return prisma.scanUpload.findMany({ where });
  }

  async count(where?: Prisma.ScanUploadWhereInput): Promise<number> {
    return prisma.scanUpload.count({ where });
  }

  async aggregate(options: Prisma.ScanUploadAggregateArgs): Promise<Prisma.GetScanUploadAggregateType<Prisma.ScanUploadAggregateArgs>> {
    return prisma.scanUpload.aggregate(options);
  }

  async create(data: Prisma.ScanUploadCreateInput): Promise<ScanUpload> {
    const result = await prisma.scanUpload.create({ data });
    return result as ScanUpload;
  }

  async update(id: string, data: Prisma.ScanUploadUpdateInput): Promise<ScanUpload | null> {
    const result = await prisma.scanUpload.update({ where: { id }, data });
    return result as ScanUpload | null;
  }

  async deleteMany(where: Prisma.ScanUploadWhereInput): Promise<number> {
    const result = await prisma.scanUpload.deleteMany({ where });
    return result.count;
  }
}

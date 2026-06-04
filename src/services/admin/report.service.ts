import prisma from '@/lib/prisma';

export interface ReportStats {
  totalReports: number;
  reportsByStatus: {
    draft: number;
    published: number;
    archived: number;
  };
  reportsByType: Record<string, number>;
}

export interface BulkReport {
  id: string;
  userId: string;
  assetId?: string;
  title: string;
  type: string;
  status: 'draft' | 'published' | 'archived';
  version: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BulkReportsResponse {
  reports: BulkReport[];
  total: number;
}

export interface DeleteBulkReportsResponse {
  deletedCount: number;
  message: string;
}

export interface ReportService {
  getReportStats(): Promise<ReportStats>;
  getBulkReports(limit?: number, offset?: number): Promise<BulkReportsResponse>;
  deleteBulkReports(reportIds: string[]): Promise<DeleteBulkReportsResponse>;
}

export class ReportServiceImpl implements ReportService {
  async getReportStats(): Promise<ReportStats> {
    try {
      const [
        totalReports,
        draftCount,
        publishedCount,
        archivedCount,
        typeDistribution,
      ] = await Promise.all([
        prisma.report.count(),
        prisma.report.count({ where: { status: 'draft' } }),
        prisma.report.count({ where: { status: 'published' } }),
        prisma.report.count({ where: { status: 'archived' } }),
        prisma.report.groupBy({
          by: ['type'],
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
        }),
      ]);

      const reportsByType = typeDistribution.reduce(
        (acc, curr) => {
          acc[curr.type] = curr._count.id;
          return acc;
        },
        {} as Record<string, number>
      );

      return {
        totalReports,
        reportsByStatus: {
          draft: draftCount,
          published: publishedCount,
          archived: archivedCount,
        },
        reportsByType,
      };
    } catch (error) {
      console.error('ReportService getReportStats error:', error);
      throw new Error('보고서 통계를 조회하는 중 오류가 발생했습니다.');
    }
  }

  async getBulkReports(limit = 50, offset = 0): Promise<BulkReportsResponse> {
    try {
      const [reports, total] = await Promise.all([
        prisma.report.findMany({
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit,
          select: {
            id: true,
            userId: true,
            assetId: true,
            title: true,
            type: true,
            status: true,
            version: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.report.count(),
      ]);

      return {
        reports: reports.map((r) => ({ ...r, assetId: r.assetId ?? undefined, status: r.status as BulkReport['status'] })),
        total,
      };
    } catch (error) {
      console.error('ReportService getBulkReports error:', error);
      throw new Error('보고서 목록을 조회하는 중 오류가 발생했습니다.');
    }
  }

  async deleteBulkReports(reportIds: string[]): Promise<DeleteBulkReportsResponse> {
    try {
      if (reportIds.length === 0) {
        return {
          deletedCount: 0,
          message: '삭제할 보고서가 없습니다.',
        };
      }

      const result = await prisma.report.deleteMany({
        where: { id: { in: reportIds } },
      });
      const deletedCount = result.count;

      return {
        deletedCount,
        message: `${deletedCount}개의 보고서가 삭제되었습니다.`,
      };
    } catch (error) {
      console.error('ReportService deleteBulkReports error:', error);
      throw new Error('보고서를 삭제하는 중 오류가 발생했습니다.');
    }
  }
}

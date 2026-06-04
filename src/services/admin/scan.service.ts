import prisma from '@/lib/prisma';

export interface ScanStats {
  totalScans: number;
  recentScans: number; // 최근 30 일
  avgScore: number;
  severityDistribution: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  scansByStatus: {
    completed: number;
    failed: number;
    processing: number;
  };
}

export interface BulkScan {
  id: string;
  fileName: string;
  originalName: string;
  status: 'completed' | 'failed' | 'processing';
  score: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  createdAt: Date;
}

export interface BulkScansResponse {
  scans: BulkScan[];
  total: number;
}

export interface DeleteBulkScansResponse {
  deletedCount: number;
  message: string;
}

export interface ScanStatsResponse {
  stats: ScanStats;
}

export interface ScanService {
  getScanStats(): Promise<ScanStats>;
  getBulkScans(limit?: number, offset?: number): Promise<BulkScansResponse>;
  deleteBulkScans(scanIds: string[]): Promise<DeleteBulkScansResponse>;
}

export class ScanServiceImpl implements ScanService {
  async getScanStats(): Promise<ScanStats> {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [
        totalScans,
        recentScans,
        avgScoreResult,
        severitySums,
        statusCounts,
      ] = await Promise.all([
        prisma.scanUpload.count(),
        prisma.scanUpload.count({
          where: {
            createdAt: { gte: thirtyDaysAgo },
          },
        }),
        prisma.scanUpload.aggregate({
          _avg: { score: true },
        }),
        prisma.scanUpload.aggregate({
          _sum: {
            critical: true,
            high: true,
            medium: true,
            low: true,
          },
        }),
        Promise.all([
          prisma.scanUpload.count({ where: { status: 'completed' } }),
          prisma.scanUpload.count({ where: { status: 'failed' } }),
          prisma.scanUpload.count({ where: { status: 'processing' } }),
        ]),
      ]);

      const severityDistribution = {
        critical: severitySums._sum?.critical ?? 0,
        high: severitySums._sum?.high ?? 0,
        medium: severitySums._sum?.medium ?? 0,
        low: severitySums._sum?.low ?? 0,
      };

      const scansByStatus = {
        completed: statusCounts[0],
        failed: statusCounts[1],
        processing: statusCounts[2],
      };

      return {
        totalScans,
        recentScans,
        avgScore: Math.round(avgScoreResult._avg.score || 0),
        severityDistribution,
        scansByStatus,
      };
    } catch (error) {
      console.error('ScanService getScanStats error:', error);
      throw new Error('스캔 통계를 조회하는 중 오류가 발생했습니다.');
    }
  }

  async getBulkScans(limit = 50, offset = 0): Promise<BulkScansResponse> {
    try {
      const [scans, total] = await Promise.all([
        prisma.scanUpload.findMany({
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit,
          select: {
            id: true,
            fileName: true,
            originalName: true,
            status: true,
            score: true,
            critical: true,
            high: true,
            medium: true,
            low: true,
            createdAt: true,
          },
        }),
        prisma.scanUpload.count(),
      ]);

      return {
        scans: scans.map((s) => ({ ...s, status: s.status as BulkScan['status'] })),
        total,
      };
    } catch (error) {
      console.error('ScanService getBulkScans error:', error);
      throw new Error('스캔 목록을 조회하는 중 오류가 발생했습니다.');
    }
  }

  async deleteBulkScans(scanIds: string[]): Promise<DeleteBulkScansResponse> {
    try {
      if (scanIds.length === 0) {
        return {
          deletedCount: 0,
          message: '삭제할 스캔이 없습니다.',
        };
      }

      const scanUploads = await prisma.scanUpload.findMany({
        where: { id: { in: scanIds } },
        select: { id: true },
      });

      const scanUploadIds = scanUploads.map((s) => s.id);

      // 관련 데이터도 삭제
      await prisma.vulnerability.deleteMany({
        where: {
          scanUploadId: { in: scanUploadIds },
        },
      });

      const result = await prisma.scanUpload.deleteMany({
        where: { id: { in: scanIds } },
      });
      const deletedCount = result.count;

      return {
        deletedCount,
        message: `${deletedCount}개의 스캔 내역이 삭제되었습니다.`,
      };
    } catch (error) {
      console.error('ScanService deleteBulkScans error:', error);
      throw new Error('스캔 내역을 삭제하는 중 오류가 발생했습니다.');
    }
  }
}

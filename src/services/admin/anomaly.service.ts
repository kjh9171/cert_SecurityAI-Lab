import prisma from '@/lib/prisma';

export interface AnomalyThreshold {
  maxLoginAttempts: number;
  maxFailedLogins: number;
  maxAssetsPerUser: number;
  maxScansPerDay: number;
}

export interface DetectedAnomaly {
  id: string;
  type: 'brute_force' | 'mass_asset_creation' | 'abnormal_scan_frequency' | 'suspicious_login';
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  detectedAt: Date;
  userId?: string;
  userName?: string;
  userEmail?: string;
  evidence?: string;
}

export interface AnomalyStats {
  totalAnomalies: number;
  anomaliesByType: Record<string, number>;
  anomaliesBySeverity: Record<string, number>;
  recentAlerts: DetectedAnomaly[];
}

export interface GetAnomaliesParams {
  limit?: number;
  offset?: number;
  type?: string;
  severity?: string;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface AnomalyService {
  detectAnomalies(thresholds?: AnomalyThreshold): Promise<DetectedAnomaly[]>;
  getRecentAnomalies(params: GetAnomaliesParams): Promise<DetectedAnomaly[]>;
  getAnomalyStats(): Promise<AnomalyStats>;
}

export class AnomalyServiceImpl implements AnomalyService {
  private readonly defaultThresholds: AnomalyThreshold = {
    maxLoginAttempts: 10,
    maxFailedLogins: 5,
    maxAssetsPerUser: 20,
    maxScansPerDay: 50,
  };

  async detectAnomalies(thresholds?: AnomalyThreshold): Promise<DetectedAnomaly[]> {
    try {
      const config = { ...this.defaultThresholds, ...thresholds };
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      const anomalies: DetectedAnomaly[] = [];

      // 1. Failed login attempts (brute force detection)
      const failedLogins = await prisma.activityLog.findMany({
        where: {
          type: 'LOGIN',
          action: { contains: 'failed', mode: 'insensitive' },
          createdAt: { gte: oneHourAgo },
        },
        select: { userId: true, ip: true, createdAt: true },
      });

      const failedLoginByUser = failedLogins.reduce((acc, log) => {
        const key = log.userId;
        if (!acc[key]) {
          acc[key] = { count: 0, ips: new Set<string>(), timestamps: [] };
        }
        acc[key].count += 1;
        acc[key].ips.add(log.ip || '');
        acc[key].timestamps.push(log.createdAt);
        return acc;
      }, {} as Record<string, { count: number; ips: Set<string>; timestamps: Date[] }>);

      Object.entries(failedLoginByUser).forEach(([userId, data]) => {
        if (data.count >= config.maxFailedLogins) {
          anomalies.push({
            id: `anomaly_${Date.now()}_${userId}`,
            type: 'brute_force',
            severity: data.count >= config.maxFailedLogins * 2 ? 'critical' : 'high',
            description: `사용자 ${userId} 에서 ${data.count} 회 연속 로그인 실패`,
            detectedAt: now,
            userId,
            userName: undefined,
            userEmail: undefined,
            evidence: `IP addresses: ${Array.from(data.ips).join(', ')}`,
          });
        }
      });

      return anomalies;
    } catch (error) {
      console.error('AnomalyService detectAnomalies error:', error);
      throw new Error('이상행위를 감지하는 중 오류가 발생했습니다.');
    }
  }

  async getRecentAnomalies(params: GetAnomaliesParams): Promise<DetectedAnomaly[]> {
    try {
      const where: Record<string, unknown> = {};

      if (params.type) {
        where.type = params.type;
      }

      if (params.userId) {
        where.userId = params.userId;
      }

      const logs = await prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: params.offset || 0,
        take: params.limit || 50,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              plan: true,
            },
          },
        },
      });

      return logs.map((log) => ({
        id: log.id,
        type: 'suspicious_login' as const,
        severity: 'medium' as const,
        description: `${log.type}: ${log.action}`,
        detectedAt: log.createdAt,
        userId: log.userId,
        userName: log.user?.name ?? undefined,
        userEmail: log.user?.email ?? undefined,
      }));
    } catch (error) {
      console.error('AnomalyService getRecentAnomalies error:', error);
      throw new Error('이상행위 기록을 조회하는 중 오류가 발생했습니다.');
    }
  }

  async getAnomalyStats(): Promise<AnomalyStats> {
    try {
      const recentAlerts = await this.getRecentAnomalies({ limit: 10 });

      return {
        totalAnomalies: recentAlerts.length,
        anomaliesByType: {},
        anomaliesBySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
        recentAlerts,
      };
    } catch (error) {
      console.error('AnomalyService getAnomalyStats error:', error);
      throw new Error('이상행위 통계를 조회하는 중 오류가 발생했습니다.');
    }
  }
}

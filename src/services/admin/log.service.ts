import prisma from '@/lib/prisma';

export type LogType = 'LOGIN' | 'LOGOUT' | 'ASSET_CREATE' | 'ASSET_UPDATE' | 'ASSET_DELETE' | 'SCAN_UPLOAD' | 'SCAN_ANALYZE' | 'SCAN_UPDATE' | 'SCAN_DELETE' | 'REPORT_VIEW' | 'REPORT_CREATE' | 'REPORT_UPDATE' | 'REPORT_DELETE' | 'GAP_UPDATE' | 'MANUAL_UPDATE' | 'INQUIRY_CREATE' | 'ADMIN_ACTION' | 'NETWORK_DIAGRAM_CREATE' | 'NETWORK_DIAGRAM_DELETE';

export interface LogFilters {
  type?: LogType;
  userId?: string;
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface GetLogsParams {
  page: number;
  pageSize: number;
  type?: LogType;
  userId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sortDir?: 'asc' | 'desc';
}

export interface ActivityLog {
  id: string;
  userId: string;
  type: LogType;
  action: string;
  target?: string;
  ip?: string;
  userAgent?: string;
  createdAt: Date;
  user?: {
    id: string;
    name: string | null;
    email: string | null;
    role: 'USER' | 'MANAGER' | 'ADMIN';
    plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  } | null;
}

export interface GetLogsResponse {
  logs: ActivityLog[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  filters: {
    types: Array<{ type: LogType; count: number }>;
    users: Array<{ id: string; name: string | null; email: string | null }>;
  };
}

export interface LogService {
  getLogs(params: GetLogsParams): Promise<GetLogsResponse>;
  filterLogs(filters: LogFilters): Promise<ActivityLog[]>;
  getRecentActivity(limit: number): Promise<ActivityLog[]>;
}

export class LogServiceImpl implements LogService {
  async getLogs(params: GetLogsParams): Promise<GetLogsResponse> {
    try {
      const page = Math.max(1, parseInt(String(params.page || '1')));
      const pageSize = Math.min(100, Math.max(1, parseInt(String(params.pageSize || '30'))));
      const sortDir = params.sortDir === 'asc' ? 'asc' : 'desc';

      const where: Record<string, unknown> = {};

      if (params.type) {
        where.type = params.type;
      }

      if (params.userId) {
        where.userId = params.userId;
      }

      // Date range filter
      const dateFilter: Record<string, Date> = {};
      if (params.dateFrom) {
        dateFilter.gte = new Date(params.dateFrom);
      }
      if (params.dateTo) {
        dateFilter.lte = new Date(params.dateTo + 'T23:59:59.999Z');
      }
      if (Object.keys(dateFilter).length > 0) {
        where.createdAt = dateFilter;
      }

      // Search filter
      if (params.search) {
        where.OR = [
          { action: { contains: params.search, mode: 'insensitive' } },
          { target: { contains: params.search, mode: 'insensitive' } },
          { ip: { contains: params.search, mode: 'insensitive' } },
        ];
      }

      const [logs, total] = await Promise.all([
        prisma.activityLog.findMany({
          where,
          orderBy: { createdAt: sortDir === 'desc' ? 'desc' : 'asc' },
          skip: (page - 1) * pageSize,
          take: pageSize,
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
        }),
        prisma.activityLog.count({ where }),
      ]);

      // Get unique log types and users for filter dropdowns
      const [logTypes, activeUsers] = await Promise.all([
        prisma.activityLog.groupBy({
          by: ['type'],
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
        }),
        prisma.activityLog.findMany({
          where: {
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
          select: { userId: true, user: { select: { id: true, name: true, email: true } } },
          distinct: ['userId'],
        }),
      ]);

      const mappedLogs: ActivityLog[] = logs.map((log) => ({
        ...log,
        target: log.target ?? undefined,
        ip: log.ip ?? undefined,
        userAgent: log.userAgent ?? undefined,
      }));

      return {
        logs: mappedLogs,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
        filters: {
          types: logTypes.map((t) => ({ type: t.type as LogType, count: t._count.id })),
          users: activeUsers
            .filter((u) => u.user)
            .map((u) => ({ id: u.userId, name: u.user.name, email: u.user.email })),
        },
      };
    } catch (error) {
      console.error('LogService getLogs error:', error);
      throw new Error('로그를 조회하는 중 오류가 발생했습니다.');
    }
  }

  async filterLogs(filters: LogFilters): Promise<ActivityLog[]> {
    try {
      const where: Record<string, unknown> = {};

      if (filters.type) {
        where.type = filters.type;
      }

      if (filters.userId) {
        where.userId = filters.userId;
      }

      // Date range filter
      const dateFilter: Record<string, Date> = {};
      if (filters.dateFrom) {
        dateFilter.gte = new Date(filters.dateFrom);
      }
      if (filters.dateTo) {
        dateFilter.lte = new Date(filters.dateTo + 'T23:59:59.999Z');
      }
      if (Object.keys(dateFilter).length > 0) {
        where.createdAt = dateFilter;
      }

      // Search filter
      if (filters.search) {
        where.OR = [
          { action: { contains: filters.search, mode: 'insensitive' } },
          { target: { contains: filters.search, mode: 'insensitive' } },
          { ip: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      const logs = await prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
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
        ...log,
        target: log.target ?? undefined,
        ip: log.ip ?? undefined,
        userAgent: log.userAgent ?? undefined,
      }));
    } catch (error) {
      console.error('LogService filterLogs error:', error);
      throw new Error('로그를 필터링하는 중 오류가 발생했습니다.');
    }
  }

  async getRecentActivity(limit = 50): Promise<ActivityLog[]> {
    try {
      const logs = await prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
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
        ...log,
        target: log.target ?? undefined,
        ip: log.ip ?? undefined,
        userAgent: log.userAgent ?? undefined,
      }));
    } catch (error) {
      console.error('LogService getRecentActivity error:', error);
      throw new Error('최근 활동을 조회하는 중 오류가 발생했습니다.');
    }
  }
}

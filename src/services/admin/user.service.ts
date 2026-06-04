import prisma from '@/lib/prisma';

export interface UserStats {
  totalUsers: number;
  planDistribution: {
    FREE: number;
    PRO: number;
    ENTERPRISE: number;
  };
  roleDistribution: {
    USER: number;
    MANAGER: number;
    ADMIN: number;
  };
  activeUsers: number;
  suspendedUsers: number;
  securityOfficers: number;
}

export interface SuspendedUser {
  id: string;
  name: string | null;
  email: string | null;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  suspendedAt?: Date;
  suspendReason?: string | null;
}

export interface RoleUpdateInput {
  userId: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
}

export interface UserStatsResponse {
  stats: UserStats;
}

export interface SuspendedUsersResponse {
  users: SuspendedUser[];
  count: number;
}

export interface UserRoleUpdateResponse {
  success: boolean;
  userId: string;
  previousRole: 'USER' | 'MANAGER' | 'ADMIN';
  newRole: 'USER' | 'MANAGER' | 'ADMIN';
}

export interface UserService {
  getUserStats(): Promise<UserStats>;
  getSuspendedUsers(): Promise<SuspendedUser[]>;
  updateUserRole(userId: string, role: 'USER' | 'MANAGER' | 'ADMIN'): Promise<UserRoleUpdateResponse>;
  suspendUser(userId: string, reason?: string): Promise<void>;
  unsuspendUser(userId: string): Promise<void>;
}

export class UserServiceImpl implements UserService {
  async getUserStats(): Promise<UserStats> {
    try {
      const [
        totalUsers,
        freeUsers,
        proUsers,
        enterpriseUsers,
        userRoleCounts,
        activeUsers,
        suspendedUserCount,
        securityOfficers,
      ] = await Promise.all([
        prisma.user.count({ where: { NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'FREE', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'PRO', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'ENTERPRISE', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.groupBy({
          by: ['role'],
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
        }),
        prisma.user.count({ where: { status: 'ACTIVE', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { status: 'SUSPENDED', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { isSecurityOfficer: true, NOT: { email: { startsWith: 'guest_' } } } }),
      ]);

      const roleDistribution = userRoleCounts.reduce(
        (acc, curr) => {
          acc[curr.role] = curr._count.id;
          return acc;
        },
        { USER: 0, MANAGER: 0, ADMIN: 0 } as { USER: number; MANAGER: number; ADMIN: number }
      );

      return {
        totalUsers,
        planDistribution: {
          FREE: freeUsers,
          PRO: proUsers,
          ENTERPRISE: enterpriseUsers,
        },
        roleDistribution,
        activeUsers,
        suspendedUsers: suspendedUserCount,
        securityOfficers,
      };
    } catch (error) {
      console.error('UserService getUserStats error:', error);
      throw new Error('사용자 통계를 조회하는 중 오류가 발생했습니다.');
    }
  }

  async getSuspendedUsers(): Promise<SuspendedUser[]> {
    try {
      const suspendedUsers = await prisma.user.findMany({
        where: {
          status: 'SUSPENDED',
          NOT: { email: { startsWith: 'guest_' } },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          plan: true,
          suspendedAt: true,
          suspendReason: true,
        },
        orderBy: { suspendedAt: 'desc' },
      });

      return suspendedUsers.map((u) => ({
        ...u,
        suspendedAt: u.suspendedAt ?? undefined,
        suspendReason: u.suspendReason ?? undefined,
      }));
    } catch (error) {
      console.error('UserService getSuspendedUsers error:', error);
      throw new Error('정지된 사용자를 조회하는 중 오류가 발생했습니다.');
    }
  }

  async updateUserRole(
    userId: string,
    role: 'USER' | 'MANAGER' | 'ADMIN'
  ): Promise<UserRoleUpdateResponse> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, id: true },
      });

      if (!user) {
        throw new Error('사용자를 찾을 수 없습니다.');
      }

      const previousRole = user.role;

      await prisma.user.update({
        where: { id: userId },
        data: { role },
      });

      return {
        success: true,
        userId,
        previousRole,
        newRole: role,
      };
    } catch (error) {
      console.error('UserService updateUserRole error:', error);
      throw new Error('사용자 역할을 업데이트하는 중 오류가 발생했습니다.');
    }
  }

  async suspendUser(userId: string, reason?: string): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new Error('사용자를 찾을 수 없습니다.');
      }

      await prisma.user.update({
        where: { id: userId },
        data: {
          status: 'SUSPENDED',
          suspendedAt: new Date(),
          suspendReason: reason || null,
        },
      });
    } catch (error) {
      console.error('UserService suspendUser error:', error);
      throw new Error('사용자를 정지하는 중 오류가 발생했습니다.');
    }
  }

  async unsuspendUser(userId: string): Promise<void> {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: {
          status: 'ACTIVE',
          suspendedAt: null,
          suspendReason: null,
        },
      });
    } catch (error) {
      console.error('UserService unsuspendUser error:', error);
      throw new Error('사용자를 해제하는 중 오류가 발생했습니다.');
    }
  }
}

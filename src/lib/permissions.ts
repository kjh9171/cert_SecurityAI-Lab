import { prisma } from '@/lib/prisma';

const PAGE_KEYS = [
  'dashboard',
  'diagnose',
  'gap-analysis',
  'operation-statement',
  'documents',
  'boards',
  'billing',
] as const;

export type PageKey = typeof PAGE_KEYS[number];

export interface UserPermissionData {
  pageKey: string;
  canRead: boolean;
  canWrite: boolean;
}

export async function getUserPermissions(userId: string): Promise<UserPermissionData[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  // SUPER_ADMIN은 모든 권한 자동 부여
  if (user?.role === 'SUPER_ADMIN') {
    return PAGE_KEYS.map(pageKey => ({
      pageKey,
      canRead: true,
      canWrite: true,
    }));
  }

  const permissions = await prisma.userPermission.findMany({
    where: { userId },
  });

  const result: UserPermissionData[] = PAGE_KEYS.map(pageKey => {
    const existing = permissions.find(p => p.pageKey === pageKey);
    return {
      pageKey,
      canRead: existing?.canRead ?? true,
      canWrite: existing?.canWrite ?? true,
    };
  });

  return result;
}

export async function checkPermission(
  userId: string,
  pageKey: PageKey,
  action: 'read' | 'write'
): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  // SUPER_ADMIN은 모든 권한 자동 허용
  if (user?.role === 'SUPER_ADMIN') return true;

  const permission = await prisma.userPermission.findUnique({
    where: { userId_pageKey: { userId, pageKey } },
  });

  if (!permission) return true;

  return action === 'read' ? permission.canRead : permission.canWrite;
}

export async function upsertUserPermission(
  userId: string,
  pageKey: string,
  canRead: boolean,
  canWrite: boolean
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  // SUPER_ADMIN은 권한 수정 불가
  if (user?.role === 'SUPER_ADMIN') {
    throw new Error('SUPER_ADMIN 권한은 수정할 수 없습니다.');
  }

  return prisma.userPermission.upsert({
    where: { userId_pageKey: { userId, pageKey } },
    update: { canRead, canWrite },
    create: { userId, pageKey, canRead, canWrite },
  });
}

export async function ensureDefaultPermissions(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  // SUPER_ADMIN은 기본 권한 생성 불필요
  if (user?.role === 'SUPER_ADMIN') return;

  const existing = await prisma.userPermission.count({ where: { userId } });
  if (existing === 0) {
    await Promise.all(
      PAGE_KEYS.map(pageKey =>
        prisma.userPermission.create({
          data: { userId, pageKey, canRead: true, canWrite: true },
        })
      )
    );
  }
}

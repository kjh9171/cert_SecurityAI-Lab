import { Role, Permission, RoleLevel, ROLE_PERMISSIONS, RBACUser } from '@/types/rbac';

export function hasPermission(user: RBACUser | null, permission: Permission): boolean {
  if (!user) return false;
  const allowed = ROLE_PERMISSIONS[user.role] ?? [];
  return allowed.includes(permission);
}

export function hasRole(user: RBACUser | null, requiredRole: Role): boolean {
  if (!user) return false;
  const userLevel = RoleLevel[user.role] ?? 0;
  const requiredLevel = RoleLevel[requiredRole] ?? 0;
  return userLevel >= requiredLevel;
}

export function hasAnyRole(user: RBACUser | null, roles: Role[]): boolean {
  if (!user) return false;
  return roles.includes(user.role);
}

export function canAccessRoute(user: RBACUser | null, pathname: string): boolean {
  if (!user) return false;

  if (pathname.startsWith('/admin')) {
    return checkAdminAccess(user, pathname);
  }

  if (pathname.startsWith('/gap') || pathname.startsWith('/manual')) {
    return checkGapManualAccess(user, pathname);
  }

  if (pathname.startsWith('/consulting')) {
    return user.plan === 'ENTERPRISE';
  }

  // /reports 게이트 없음 — v2.x 매트릭스상 전 인증 사용자 허용(의도적; PDF 등은 canPdfReport로 내부 게이팅)
  return true;
}

function checkAdminAccess(user: RBACUser, pathname: string): boolean {
  const isIsmsSpecOrReview = pathname.startsWith('/admin/isms-specs') || pathname.startsWith('/admin/isms-review');
  if (isIsmsSpecOrReview) {
    return user.role === 'ADMIN' || user.canInitiateIsmsReview === true;
  }
  return user.role === 'ADMIN';
}

function checkGapManualAccess(user: RBACUser, pathname: string): boolean {
  if (user.plan === 'PRO' || user.plan === 'ENTERPRISE') return true;

  const isIsmsManuals = pathname.startsWith('/gap/isms-manuals');
  const isManualReview = pathname.startsWith('/manual/review');

  if ((isIsmsManuals || isManualReview) &&
      (user.role === 'ADMIN' || user.role === 'MANAGER' || user.canInitiateIsmsReview === true)) {
    return true;
  }

  return false;
}

export function canAccessApi(user: RBACUser | null, pathname: string, _method: string): { allowed: boolean; status: number; message: string } {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _ = _method;
  if (!user) {
    return { allowed: false, status: 401, message: '인증이 필요합니다.' };
  }

  if (pathname.startsWith('/api/admin')) {
    if (user.role === 'ADMIN') {
      return { allowed: true, status: 200, message: '' };
    }
    return { allowed: false, status: 403, message: '관리자 권한이 필요합니다.' };
  }

  return { allowed: true, status: 200, message: '' };
}

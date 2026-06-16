import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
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

export async function adminRouteGuard(method: string): Promise<{
  allowed: boolean;
  response: NextResponse | null;
  user: RBACUser | null;
}> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { allowed: false, response: NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 }), user: null };
    }

    const rbacUser: RBACUser = {
      id: session.user.id,
      role: (session.user.role as Role) || 'USER',
      plan: (session.user.plan as 'FREE' | 'PRO' | 'ENTERPRISE') || 'FREE',
      name: session.user.name,
      email: session.user.email,
      company: session.user.company,
      canInitiateIsmsReview: session.user.canInitiateIsmsReview ?? false,
      isSecurityOfficer: session.user.isSecurityOfficer ?? false,
    };

    const check = canAccessApi(rbacUser, '/api/admin', method);
    if (!check.allowed) {
      return { allowed: false, response: NextResponse.json({ message: check.message }, { status: check.status }), user: rbacUser };
    }

    return { allowed: true, response: null, user: rbacUser };
  } catch {
    return { allowed: false, response: NextResponse.json({ message: '인증 처리 중 오류가 발생했습니다.' }, { status: 500 }), user: null };
  }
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

  if (pathname.startsWith('/reports')) {
    return user.plan === 'PRO' || user.plan === 'ENTERPRISE';
  }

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

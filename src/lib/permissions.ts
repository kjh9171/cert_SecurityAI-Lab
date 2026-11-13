import { NextResponse } from 'next/server';
import { Role, RBACUser } from '@/types/rbac';
import { canAccessApi } from '@/lib/permissions-core';

export {
  hasPermission,
  hasRole,
  hasAnyRole,
  canAccessRoute,
  canAccessApi,
} from '@/lib/permissions-core';

export async function adminRouteGuard(method: string): Promise<{
  allowed: boolean;
  response: NextResponse | null;
  user: RBACUser | null;
}> {
  try {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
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

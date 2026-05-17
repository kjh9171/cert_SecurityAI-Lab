/**
 * RBAC 미들웨어
 * API 요청 시 사용자의 권한을 검증하는 보안 필터
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

interface RoutePermissionRule {
  pathPattern: RegExp;
  requiredPermission: string;
  requiredRole?: string[];
  actionType: string;
}

const ROUTE_PERMISSION_RULES: RoutePermissionRule[] = [
  {
    pathPattern: /^\/api\/admin\/users/,
    requiredPermission: 'dashboard',
    requiredRole: ['ADMIN', 'SUPER_ADMIN'],
    actionType: 'Admin_Users_Access',
  },
  {
    pathPattern: /^\/api\/admin\/controls/,
    requiredPermission: 'dashboard',
    requiredRole: ['ADMIN', 'SUPER_ADMIN'],
    actionType: 'Admin_Controls_Access',
  },
  {
    pathPattern: /^\/api\/admin\/payments/,
    requiredPermission: 'billing',
    requiredRole: ['ADMIN', 'SUPER_ADMIN'],
    actionType: 'Admin_Payments_Access',
  },
  {
    pathPattern: /^\/api\/admin\/scripts/,
    requiredPermission: 'dashboard',
    requiredRole: ['ADMIN', 'SUPER_ADMIN'],
    actionType: 'Admin_Scripts_Access',
  },
  {
    pathPattern: /^\/api\/admin\/logs/,
    requiredPermission: 'dashboard',
    requiredRole: ['ADMIN', 'SUPER_ADMIN'],
    actionType: 'Admin_Logs_Access',
  },
  {
    pathPattern: /^\/api\/operation-statement/,
    requiredPermission: 'operation-statement',
    actionType: 'OperationStatement_Access',
  },
  {
    pathPattern: /^\/api\/gap-analysis/,
    requiredPermission: 'gap-analysis',
    actionType: 'GapAnalysis_Access',
  },
  {
    pathPattern: /^\/api\/report\/download/,
    requiredPermission: 'documents',
    actionType: 'Report_Download',
  },
  {
    pathPattern: /^\/api\/diagnose/,
    requiredPermission: 'diagnose',
    actionType: 'Diagnose_Access',
  },
];

export async function rbacMiddleware(
  request: NextRequest,
  userId: string
): Promise<NextResponse | null> {
  const pathname = request.nextUrl.pathname;
  const method = request.method;

  const matchingRule = ROUTE_PERMISSION_RULES.find(rule =>
    rule.pathPattern.test(pathname)
  );

  if (!matchingRule) {
    return null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, name: true, email: true },
    });

    if (!user) {
      return NextResponse.json({ error: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    }

    if (matchingRule.requiredRole && !matchingRule.requiredRole.includes(user.role)) {
      await logActivity({
        userId,
        userName: user.name || undefined,
        userEmail: user.email,
        actionType: 'Unauthorized_Access_Attempt',
        targetResource: pathname,
        method,
        metadata: { requiredRoles: matchingRule.requiredRole, userRole: user.role },
      });

      return NextResponse.json(
        { error: '접근 권한이 없습니다. 관리자에게 문의하세요.' },
        { status: 403 }
      );
    }

    if (user.role !== 'SUPER_ADMIN') {
      const permission = await prisma.userPermission.findUnique({
        where: { userId_pageKey: { userId, pageKey: matchingRule.requiredPermission } },
      });

      const hasAccess = method === 'GET'
        ? (permission?.canRead ?? true)
        : (permission?.canWrite ?? true);

      if (!hasAccess) {
        await logActivity({
          userId,
          userName: user.name || undefined,
          userEmail: user.email,
          actionType: 'Permission_Denied',
          targetResource: pathname,
          method,
          metadata: {
            requiredPermission: matchingRule.requiredPermission,
            action: method,
            canRead: permission?.canRead,
            canWrite: permission?.canWrite,
          },
        });

        return NextResponse.json(
          { error: '해당 기능에 대한 권한이 없습니다.' },
          { status: 403 }
        );
      }
    }

    await logActivity({
      userId,
      userName: user.name || undefined,
      userEmail: user.email,
      actionType: matchingRule.actionType,
      targetResource: pathname,
      method,
      metadata: { pathname, method },
    });

    return null;

  } catch (error) {
    console.error('RBAC middleware error:', error);
    return NextResponse.json(
      { error: '권한 검증 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

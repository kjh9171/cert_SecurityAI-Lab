import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { getPlanLimits, type PlanType } from '@/lib/pricing';

export const PLAN_ORDER: Record<PlanType, number> = {
  FREE: 0,
  PRO: 1,
  ENTERPRISE: 2,
};

export type PlanLevel = PlanType;

// 최소 플랜 요구 경로 (middleware/권한과 정합성 유지)
export const PAGE_MIN_PLAN: Record<string, PlanLevel> = {
  '/gap': 'PRO',
  '/manual': 'PRO',
  '/risk-assessment': 'PRO',
  '/grc': 'PRO',
  '/scan/results': 'PRO',
  '/reports': 'PRO',
};

export interface UserLimits {
  plan: PlanType;
  maxAssets: number;
  monthlyScans: number;
  maxTeamMembers: number;
  canPdfReport: boolean;
  canGapAnalysis: boolean;
  canOperationManual: boolean;
  canRiskAssessment: boolean;
  canScanResults: boolean;
  canRemediationTracking: boolean;
  canWhitelabel: boolean;
  canScheduledDiagnostics: boolean;
  canConsulting: boolean;
}

export function normalizePlan(plan?: string | null): PlanType {
  const p = (plan || 'FREE').toUpperCase();
  if (p === 'PRO' || p === 'ENTERPRISE') return p;
  return 'FREE';
}

export function meetsPlan(userPlan: string, minPlan: PlanLevel): boolean {
  return (PLAN_ORDER[normalizePlan(userPlan)] ?? 0) >= PLAN_ORDER[minPlan];
}

export function isProtectedRoute(pagePath: string): boolean {
  return Object.keys(PAGE_MIN_PLAN).some(
    (route) => pagePath === route || pagePath.startsWith(route + '/')
  );
}

async function getUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true },
  });
}

export async function requirePlan(minPlan: PlanLevel) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const user = await getUser(session.user.id);
  const plan = normalizePlan(user?.plan);
  if (!user || !meetsPlan(plan, minPlan)) {
    return NextResponse.json(
      {
        message: `${minPlan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜에서만 이용 가능한 기능입니다.`,
        code: 'PLAN_REQUIRED',
        requiredPlan: minPlan,
        currentPlan: plan,
        upgrade: true,
      },
      { status: 403 }
    );
  }
  return null;
}

export async function getUserLimits(userId: string): Promise<UserLimits | null> {
  const user = await getUser(userId);
  if (!user) return null;
  const plan = normalizePlan(user.plan);
  const limits = getPlanLimits(plan);
  return {
    plan,
    ...limits,
  };
}

function getMonthStart(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export async function getUsageStats(userId: string) {
  const limits = await getUserLimits(userId);
  if (!limits) return null;

  const monthStart = getMonthStart();
  const [assetCount, totalScans, monthlyScans] = await Promise.all([
    prisma.asset.count({ where: { userId } }),
    prisma.scanUpload.count({ where: { userId } }),
    prisma.scanUpload.count({ where: { userId, createdAt: { gte: monthStart } } }),
  ]);

  return {
    plan: limits.plan,
    assets: { used: assetCount, max: limits.maxAssets },
    scans: { used: monthlyScans, max: limits.monthlyScans, total: totalScans, period: 'monthly' as const },
    diagnostics: { used: monthlyScans, max: limits.monthlyScans },
  };
}

export async function checkAssetLimit(userId: string): Promise<{ allowed: boolean; reason?: string; code?: string; used?: number; max?: number }> {
  const limits = await getUserLimits(userId);
  if (!limits) return { allowed: false, reason: '사용자를 찾을 수 없습니다.', code: 'USER_NOT_FOUND' };
  if (!Number.isFinite(limits.maxAssets)) return { allowed: true, used: 0, max: limits.maxAssets };

  const used = await prisma.asset.count({ where: { userId } });
  if (used >= limits.maxAssets) {
    return {
      allowed: false,
      used,
      max: limits.maxAssets,
      code: 'ASSET_LIMIT_REACHED',
      reason: `${limits.plan} 플랜은 자산을 최대 ${limits.maxAssets}개까지 등록할 수 있습니다. 업그레이드가 필요합니다.`,
    };
  }
  return { allowed: true, used, max: limits.maxAssets };
}

export async function checkDiagnosticLimit(userId: string): Promise<{ allowed: boolean; reason?: string; code?: string; used?: number; max?: number }> {
  const limits = await getUserLimits(userId);
  if (!limits) return { allowed: false, reason: '사용자를 찾을 수 없습니다.', code: 'USER_NOT_FOUND' };
  if (!Number.isFinite(limits.monthlyScans)) return { allowed: true, used: 0, max: limits.monthlyScans };

  const used = await prisma.scanUpload.count({ where: { userId, createdAt: { gte: getMonthStart() } } });
  if (used >= limits.monthlyScans) {
    return {
      allowed: false,
      used,
      max: limits.monthlyScans,
      code: 'SCAN_LIMIT_REACHED',
      reason: `${limits.plan} 플랜은 월 ${limits.monthlyScans}회까지 진단할 수 있습니다. 업그레이드가 필요합니다.`,
    };
  }
  return { allowed: true, used, max: limits.monthlyScans };
}

export async function checkAdminOverride(
  userId: string,
  pagePath: string
): Promise<{ access: 'ALLOW' | 'DENY'; reason?: string } | null> {
  const { default: db } = await import('@/lib/prisma');
  const override = await db.pageAccessOverride.findUnique({
    where: { userId_pagePath: { userId, pagePath } },
  });
  if (!override) return null;
  if (override.expiresAt && new Date() > override.expiresAt) return null;
  return {
    access: override.access as 'ALLOW' | 'DENY',
    reason: override.reason || undefined,
  };
}

export async function canAccessPage(
  userId: string,
  userPlan: string,
  pagePath: string
): Promise<{ allowed: boolean; reason?: string; overridden?: boolean }> {
  const override = await checkAdminOverride(userId, pagePath);
  if (override) {
    return {
      allowed: override.access === 'ALLOW',
      reason:
        override.access === 'ALLOW'
          ? '관리자에 의해 접근이 허용되었습니다.'
          : '관리자에 의해 접근이 차단되었습니다.',
      overridden: true,
    };
  }
  const minPlan = PAGE_MIN_PLAN[pagePath];
  if (!minPlan) return { allowed: true };
  const allowed = meetsPlan(userPlan, minPlan);
  return {
    allowed,
    reason: allowed
      ? undefined
      : `해당 페이지는 ${minPlan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜 이상에서만 이용 가능합니다.`,
  };
}

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

// ============================================================
// 플랜 등급 숫자 매핑 (숫자가 높을수록 상위 플랜)
// ============================================================
const PLAN_ORDER: Record<string, number> = {
  FREE: 0,
  PRO: 1,
  ENTERPRISE: 2,
};

type PlanLevel = 'FREE' | 'PRO' | 'ENTERPRISE';

// ============================================================
// 페이지별로 접근에 필요한 최소 플랜 등급 정의
// Route handler / API 레벨에서 체크할 때 사용
// ============================================================
const PAGE_MIN_PLAN: Record<string, string> = {
  '/reports': 'ENTERPRISE',
  '/gap': 'ENTERPRISE',
  '/manual': 'ENTERPRISE',
  '/consulting': 'ENTERPRISE',
};

/**
 * Check if user's plan meets minimum requirement
 */
export function meetsPlan(userPlan: string, minPlan: PlanLevel): boolean {
  return (PLAN_ORDER[userPlan] ?? 0) >= PLAN_ORDER[minPlan];
}

/**
 * Server-side session check with plan requirement.
 * Returns NextResponse error if unauthorized, null if allowed.
 */
export async function requirePlan(minPlan: PlanLevel) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
   const user = await prisma.user.findUnique({
     where: { id: session.user.id },
     select: { plan: true },
   });
   if (!user || !meetsPlan(user.plan, minPlan)) {
     return NextResponse.json(
       { message: `${minPlan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜에서만 이용 가능한 기능입니다.` },
       { status: 403 }
     );
   }
  return null; // allowed
}

/**
 * Get the user's current plan and usage limits
 */
export async function getUserLimits(userId: string) {
   const user = await prisma.user.findUnique({
     where: { id: userId },
      select: { plan: true },
   });

  if (!user) return null;

      const isFree = user.plan === 'FREE';

   return {
      plan: user.plan,
     maxAssets: isFree ? 1 : Infinity,
     maxDiagnostics: isFree ? 1 : Infinity,
      maxTeamMembers: user.plan === 'FREE' ? 0 : user.plan === 'PRO' ? 3 : Infinity,
    canPdfReport: !isFree,
    canGapAnalysis: !isFree,
    canOperationManual: !isFree,
     canWhitelabel: user.plan === 'ENTERPRISE',
    canScheduledDiagnostics: !isFree,
     canConsulting: user.plan === 'ENTERPRISE',
   };
}

/**
 * Check if user can add more assets
 */
export async function checkAssetLimit(userId: string): Promise<{ allowed: boolean; reason?: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
      select: { plan: true },
  });
   if (!user) return { allowed: false, reason: 'USER_NOT_FOUND' };
    if (user.plan !== 'FREE') return { allowed: true };

  const count = await prisma.asset.count({ where: { userId } });
  if (count >= 1) return { allowed: false, reason: 'FREE_ASSET_LIMIT' };
  return { allowed: true };
}

/**
 * Check if user can start a new diagnostic
 */
export async function checkDiagnosticLimit(userId: string): Promise<{ allowed: boolean; reason?: string }> {
   const user = await prisma.user.findUnique({
     where: { id: userId },
      select: { plan: true },
   });
   if (!user) return { allowed: false, reason: 'USER_NOT_FOUND' };
    if (user.plan !== 'FREE') return { allowed: true };

  const count = await prisma.scanUpload.count({ where: { userId } });
  if (count >= 1) return { allowed: false, reason: 'FREE_DIAGNOSTIC_LIMIT' };
  return { allowed: true };
}

/**
 * Get current usage stats for the dashboard
 */
export async function getUsageStats(userId: string) {
   const user = await prisma.user.findUnique({
     where: { id: userId },
      select: { plan: true },
   });
  if (!user) return null;

  const assetCount = await prisma.asset.count({ where: { userId } });
  const diagnosticCount = await prisma.scanUpload.count({ where: { userId } });

  const limits = await getUserLimits(userId);

      return {
       plan: user.plan,
      assets: { used: assetCount, max: limits?.maxAssets ?? 1 },
      diagnostics: { used: diagnosticCount, max: limits?.maxDiagnostics ?? 1 },
    };
}

// ============================================================
// 관리자 오버라이드 확인 함수
// userId와 pagePath로 PageAccessOverride를 DB에서 조회하여
// 오버라이드가 존재하고 만료되지 않았으면 해당 값을 반환한다.
// 반환값: { access, reason } | null (오버라이드 없음)
// ============================================================
export async function checkAdminOverride(
  userId: string,
  pagePath: string
): Promise<{ access: 'ALLOW' | 'DENY'; reason?: string } | null> {
  // 동적 임포트로 순환 참조 방지
  const { default: db } = await import('@/lib/prisma');
  const override = await db.pageAccessOverride.findUnique({
    where: { userId_pagePath: { userId, pagePath } },
  });
  // 오버라이드가 없으면 null 반환
  if (!override) return null;
  // 만료일시가 지난 오버라이드는 무효 처리
  if (override.expiresAt && new Date() > override.expiresAt) return null;
  return {
    access: override.access as 'ALLOW' | 'DENY',
    reason: override.reason || undefined,
  };
}

// ============================================================
// 종합 페이지 접근 권한 검사
// 우선순위:
//   1순위: 관리자 오버라이드 (ALLOW 또는 DENY)
//   2순위: 사용자 플랜 기반 접근 권한
// ============================================================
export async function canAccessPage(
  userId: string,
  userPlan: string,
  pagePath: string
): Promise<{ allowed: boolean; reason?: string; overridden?: boolean }> {
  // 1. 관리자 오버라이드 확인 (최우선 적용)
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
  // 2. 플랜 기반 접근 권한 확인 (미들웨어에서 이미 1차 체크됨)
  const minPlan = PAGE_MIN_PLAN[pagePath];
  if (!minPlan) return { allowed: true }; // 제어 대상이 아닌 페이지는 허용
  const allowed = meetsPlan(userPlan, minPlan as PlanLevel);
  return {
    allowed,
    reason: allowed
      ? undefined
      : `해당 페이지는 ${minPlan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜 이상에서만 이용 가능합니다.`,
  };
}

// ============================================================
// 보호 대상 경로인지 확인 (미들웨어에서 사용)
// ============================================================
export function isProtectedRoute(pagePath: string): boolean {
  return Object.keys(PAGE_MIN_PLAN).some(
    (route) => pagePath === route || pagePath.startsWith(route + '/')
  );
}

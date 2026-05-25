import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

const PLAN_ORDER: Record<string, number> = {
  FREE: 0,
  PRO: 1,
  ENTERPRISE: 2,
};

type PlanLevel = 'FREE' | 'PRO' | 'ENTERPRISE';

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
    select: { planType: true },
  });
  if (!user || !meetsPlan(user.planType, minPlan)) {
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
     select: { planType: true, id: true },
  });

  if (!user) return null;

     const isFree = user.planType === 'FREE';

  return {
     plan: user.planType,
    maxAssets: isFree ? 1 : Infinity,
    maxDiagnostics: isFree ? 1 : Infinity,
     maxTeamMembers: user.planType === 'FREE' ? 0 : user.planType === 'PRO' ? 3 : Infinity,
    canPdfReport: !isFree,
    canGapAnalysis: !isFree,
    canOperationManual: !isFree,
     canWhitelabel: user.planType === 'ENTERPRISE',
    canScheduledDiagnostics: !isFree,
     canConsulting: user.planType === 'ENTERPRISE',
  };
}

/**
 * Check if user can add more assets
 */
export async function checkAssetLimit(userId: string): Promise<{ allowed: boolean; reason?: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
     select: { planType: true },
  });
  if (!user) return { allowed: false, reason: 'USER_NOT_FOUND' };
   if (user.planType !== 'FREE') return { allowed: true };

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
     select: { planType: true },
  });
  if (!user) return { allowed: false, reason: 'USER_NOT_FOUND' };
   if (user.planType !== 'FREE') return { allowed: true };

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
     select: { planType: true },
  });
  if (!user) return null;

  const assetCount = await prisma.asset.count({ where: { userId } });
  const diagnosticCount = await prisma.scanUpload.count({ where: { userId } });

  const limits = await getUserLimits(userId);

     return {
      planType: user.planType,
     assets: { used: assetCount, max: limits?.maxAssets ?? 1 },
     diagnostics: { used: diagnosticCount, max: limits?.maxDiagnostics ?? 1 },
   };
}

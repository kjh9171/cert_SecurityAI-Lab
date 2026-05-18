export type PlanType = 'FREE' | 'STANDARD' | 'PREMIUM';
export type UserRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN';

export interface PlanFeature {
  maxDiagnosisPerMonth: number;
  maxAssets: number;
  aiAnalysis: boolean;
  zeroDayScanning: boolean;
  pdfDownload: boolean;
  apiAccess: boolean;
  prioritySupport: boolean;
  advancedReports: boolean;
  gapAnalysis: boolean;
  operationStatement: boolean;
}

export const PLAN_FEATURES: Record<PlanType, PlanFeature> = {
  FREE: {
    maxDiagnosisPerMonth: 1,
    maxAssets: 3,
    aiAnalysis: true,
    zeroDayScanning: false,
    pdfDownload: true,
    apiAccess: false,
    prioritySupport: false,
    advancedReports: false,
    gapAnalysis: false,
    operationStatement: false,
  },
  STANDARD: {
    maxDiagnosisPerMonth: Infinity,
    maxAssets: Infinity,
    aiAnalysis: true,
    zeroDayScanning: false,
    pdfDownload: true,
    apiAccess: false,
    prioritySupport: false,
    advancedReports: true,
    gapAnalysis: true,
    operationStatement: true,
  },
  PREMIUM: {
    maxDiagnosisPerMonth: Infinity,
    maxAssets: Infinity,
    aiAnalysis: true,
    zeroDayScanning: true,
    pdfDownload: true,
    apiAccess: true,
    prioritySupport: true,
    advancedReports: true,
    gapAnalysis: true,
    operationStatement: true,
  },
};

export const PLAN_LABELS: Record<PlanType, string> = {
  FREE: 'Free',
  STANDARD: 'Standard',
  PREMIUM: 'Premium',
};

export const PLAN_PRICES: Record<PlanType, number> = {
  FREE: 0,
  STANDARD: 29000,
  PREMIUM: 79000,
};

export function hasFeature(plan: PlanType | string | undefined | null, feature: keyof PlanFeature): boolean {
  const p = (plan || 'FREE') as PlanType;
  const features = PLAN_FEATURES[p];
  if (!features) return false;
  return Boolean(features[feature]);
}

export function getMaxDiagnosisPerMonth(plan: PlanType | string | undefined | null): number {
  return PLAN_FEATURES[(plan || 'FREE') as PlanType]?.maxDiagnosisPerMonth ?? 1;
}

export function canUseFeature(plan: PlanType | string | undefined | null, feature: keyof PlanFeature): { allowed: boolean; upgradeMessage?: string } {
  const allowed = hasFeature(plan, feature);
  if (allowed) return { allowed: true };

  const upgradeMessages: Record<string, string> = {
    zeroDayScanning: '제로데이 취약점 스캔은 Premium 플랜에서만 사용 가능합니다.',
    apiAccess: 'API 접근은 Premium 플랜에서만 제공됩니다.',
    prioritySupport: '우선技术支持는 Premium 플랜 전용입니다.',
    advancedReports: '고급 보고서는 Standard 플랜 이상에서 사용 가능합니다.',
    gapAnalysis: '갭 분석은 Standard 플랜 이상에서 사용 가능합니다.',
    operationStatement: '운영명세서는 Standard 플랜 이상에서 사용 가능합니다.',
  };

  return {
    allowed: false,
    upgradeMessage: upgradeMessages[feature] || `${feature} 기능은 상위 플랜으로 업그레이드해야 사용 가능합니다.`,
  };
}

export function getRequiredPlan(feature: keyof PlanFeature): PlanType | null {
  const entries = Object.entries(PLAN_FEATURES) as [PlanType, PlanFeature][];
  for (const [plan, features] of entries) {
    if (features[feature]) return plan;
  }
  return null;
}

export function isAdmin(role: string | undefined | null): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

export function isSuperAdmin(role: string | undefined | null): boolean {
  return role === 'SUPER_ADMIN';
}

export function canManageUsers(role: string | undefined | null): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

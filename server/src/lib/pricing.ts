export type PlanType = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface PlanLimits {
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

export interface PricingTier {
  key: PlanType;
  name: string;
  priceUsd: number;
  period: 'month' | 'custom' | 'free';
  description: string;
  paymentUrl?: string;
  contactSales?: boolean;
  features: string[];
  limitations: string[];
  limits: PlanLimits;
}

const PRO_PAYMENT_URL = process.env.NEXT_PUBLIC_PAYPAL_PRO_PAYMENT_URL || process.env.PAYPAL_PRO_PAYMENT_URL || '';
const ENTERPRISE_PAYMENT_URL = process.env.NEXT_PUBLIC_PAYPAL_ENTERPRISE_PAYMENT_URL || process.env.PAYPAL_ENTERPRISE_PAYMENT_URL || '';

export const PLAN_PRICES_USD: Record<PlanType, number> = {
  FREE: 0,
  PRO: Number(process.env.PLAN_PRO_PRICE_USD || 49),
  ENTERPRISE: 0,
};

export const PRICING: Record<PlanType, PricingTier> = {
  FREE: {
    key: 'FREE',
    name: 'Free',
    priceUsd: PLAN_PRICES_USD.FREE,
    period: 'free',
    description: '개인/소규모 팀을 위한 기본 보안 진단 체험 플랜',
    features: [
      '자산 등록 최대 3개',
      '월 5회 진단 업로드/AI 분석',
      '진단 스크립트 다운로드 및 기본 결과 확인',
      '기본 대시보드',
      '공지사항/문의/온라인 교육 이용',
    ],
    limitations: [
      'PDF 보고서 내보내기 불가',
      '갭 분석/운영명세서/위험분석 불가',
      '진단 결과 상세 관리 페이지 제한',
      '팀 협업 및 고급 기능 불가',
    ],
    limits: {
      maxAssets: 3,
      monthlyScans: 5,
      maxTeamMembers: 1,
      canPdfReport: false,
      canGapAnalysis: false,
      canOperationManual: false,
      canRiskAssessment: false,
      canScanResults: false,
      canRemediationTracking: false,
      canWhitelabel: false,
      canScheduledDiagnostics: false,
      canConsulting: false,
    },
  },
  PRO: {
    key: 'PRO',
    name: 'Pro',
    priceUsd: PLAN_PRICES_USD.PRO,
    period: 'month',
    description: '실무 보안 점검과 컴플라이언스 관리를 위한 표준 플랜',
    paymentUrl: PRO_PAYMENT_URL || undefined,
    features: [
      '자산 등록 최대 30개',
      '월 100회 진단 업로드/AI 분석',
      '진단 결과 상세/이력 관리',
      '취약점 조치 상태 관리',
      'PDF 보고서/통합 보고서',
      'ISMS-P 갭 분석',
      '운영명세서 관리',
      '위험분석',
      '팀 협업(최대 5인)',
    ],
    limitations: [
      '조직 단위 고급 관리/전담 지원은 Enterprise',
      '무제한 사용량 및 맞춤 계약은 별도 문의',
    ],
    limits: {
      maxAssets: 30,
      monthlyScans: 100,
      maxTeamMembers: 5,
      canPdfReport: true,
      canGapAnalysis: true,
      canOperationManual: true,
      canRiskAssessment: true,
      canScanResults: true,
      canRemediationTracking: true,
      canWhitelabel: false,
      canScheduledDiagnostics: true,
      canConsulting: false,
    },
  },
  ENTERPRISE: {
    key: 'ENTERPRISE',
    name: 'Enterprise',
    priceUsd: PLAN_PRICES_USD.ENTERPRISE,
    period: 'custom',
    description: '조직 규모 보안 운영 및 맞춤형 지원을 위한 엔터프라이즈 플랜',
    paymentUrl: ENTERPRISE_PAYMENT_URL || '/contact',
    contactSales: true,
    features: [
      'Pro 플랜 전체 기능',
      '자산/진단 무제한(또는 맞춤 한도)',
      '조직/팀 협업 확장',
      '전담 지원 및 맞춤형 온보딩/컨설팅',
      '맞춤형 계약 및 운영 정책 적용',
    ],
    limitations: [
      '도입 범위/요금은 별도 협의',
    ],
    limits: {
      maxAssets: Number.POSITIVE_INFINITY,
      monthlyScans: Number.POSITIVE_INFINITY,
      maxTeamMembers: Number.POSITIVE_INFINITY,
      canPdfReport: true,
      canGapAnalysis: true,
      canOperationManual: true,
      canRiskAssessment: true,
      canScanResults: true,
      canRemediationTracking: true,
      canWhitelabel: true,
      canScheduledDiagnostics: true,
      canConsulting: true,
    },
  },
};

export const PAYPAL_LINKS: Record<PlanType, string> = {
  FREE: '',
  PRO: PRICING.PRO.paymentUrl || '',
  ENTERPRISE: PRICING.ENTERPRISE.paymentUrl || '/contact',
};

export function getPricingTier(keyOrName?: string): PricingTier {
  if (!keyOrName) return PRICING.FREE;
  const key = keyOrName.toUpperCase() as PlanType;
  return PRICING[key] || PRICING.FREE;
}

export function getPlanLimits(plan?: string): PlanLimits {
  return getPricingTier(plan).limits;
}

export function formatPlanPrice(plan: PlanType): string {
  const tier = PRICING[plan];
  if (tier.period === 'free') return '$0';
  if (tier.period === 'custom') return '맞춤 견적';
  return `$${tier.priceUsd}/월`;
}

export function getPlanDisplayLabel(plan?: string): string {
  const tier = getPricingTier(plan);
  if (tier.key === 'FREE') return 'Free';
  if (tier.key === 'PRO') return `Pro ($${tier.priceUsd}/월)`;
  return 'Enterprise (맞춤)';
}

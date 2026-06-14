export interface PricingTier {
  name: string;
  price: number;
  currency: string;
  period: string;
  features: string[];
  limitations: string[];
  paypalLink?: string;
}

export const PRICING: Record<string, PricingTier> = {
  FREE: {
    name: 'Free',
    price: 0,
    currency: 'USD',
    period: 'month',
    features: [
      '자산 등록 무제한',
      '스크립트 진단 무제한',
      'AI 분석 무제한',
      '기본 대시보드',
      '조치 가이드 (제한)',
      '공지사항',
      '문의사항',
    ],
    limitations: [
      '팀 협업 불가',
      'ISMS-P Gap 분석 불가',
      '운영명세서 관리 불가',
      '보고서 서비스 (PDF) 불가',
      '24/7 기술지원 불가',
    ],
  },

  PRO: {
    name: 'Pro',
    price: 499,
    currency: 'USD',
    period: 'month',
    features: [
      '자산 등록 무제한',
      '스크립트 진단 무제한',
      'AI 분석 무제한',
      '기본 대시보드',
      '조치 가이드 전체',
      '팀 협업 (최대 3인)',
      '정기 진단 예약',
      '보고서 서비스 (PDF)',
      'ISMS-P Gap 분석',
      '운영명세서 관리',
      '24/7 기술지원',
    ],
    limitations: [
      '화이트라벨 리포트 불가',
      '전담 매니저 배정 불가',
      '전문가 컨설팅 불가',
      '맞춤형 계약 불가',
    ],
    paypalLink: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
  },

  ENTERPRISE: {
    name: 'Enterprise',
    price: 0,
    currency: 'USD',
    period: '',
    features: [
      'Pro 플랜 전체 기능',
      '화이트라벨 리포트',
      '사용자 무제한',
      '전담 매니저 배정',
      '전문가 컨설팅',
      '365일/24시간 기술지원',
      '맞춤형 계약',
    ],
    limitations: [
      '별도 견적 필요',
      '영업팀 문의 후 진행',
    ],
  },
};

export const PAYPAL_LINKS: Record<string, string> = {
  PRO: PRICING.PRO.paypalLink || '',
  ENTERPRISE: PRICING.ENTERPRISE.paypalLink || '',
};

export type PlanType = keyof typeof PRICING;

// Utility function to get pricing tier by name or key
export const getPricingTier = (keyOrName?: string): PricingTier | undefined => {
  if (!keyOrName) return PRICING.FREE;
  return PRICING[keyOrName as PlanType] || PRICING.FREE;
};
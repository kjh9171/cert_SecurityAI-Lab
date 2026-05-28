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
      'Basic vulnerability scanning',
      'ISMS-P self-assessment checklist access',
      'Standard scan report generation',
      'Community support',
      'Email notifications for scan completion',
      'Basic dashboard analytics (30-day history)',
    ],
    limitations: [
      'No AI-powered vulnerability analysis',
      'Limited to 5 scans per month',
      'No detailed ISMS-P gap analysis',
      'No custom compliance reports',
      'No priority support',
      'Standard scan queue (no priority processing)',
    ],
  },

  PRO: {
    name: 'Pro',
    price: 69,
    currency: 'USD',
    period: 'month',
    features: [
      'All Free tier features, plus:',
      'AI-powered vulnerability analysis with Google Gemini',
      'Detailed ISMS-P gap analysis and recommendations',
      'Custom compliance reports (PDF export)',
      'Extended scan history (90-day retention)',
      'Priority scan queue processing',
      'Advanced dashboard analytics',
      'Team collaboration features',
      'API access for programmatic reporting',
    ],
    limitations: [
      'Limited to 20 scans per month',
      'No multi-site compliance tracking',
      'Standard support response times (48h)',
      'Cannot initiate ISMS review submissions',
    ],
    paypalLink: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
  },

  ENTERPRISE: {
    name: 'Enterprise',
    price: 499,
    currency: 'USD',
    period: 'month',
    features: [
      'All Pro tier features, plus:',
      'Unlimited vulnerability scans',
      'Multi-site compliance tracking and reporting',
      'Custom ISMS specifications review (ISMS-P)',
      'Dedicated account manager',
      'Priority support with 24h response SLA',
      'Advanced threat intelligence feeds',
      'Real-time monitoring dashboards',
      'Executive summary reports for stakeholders',
      'On-premise deployment options',
      'Custom compliance frameworks integration',
    ],
    limitations: [
      'Requires annual contract commitment (optional)',
      'SOW required for custom features',
    ],
    paypalLink: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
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

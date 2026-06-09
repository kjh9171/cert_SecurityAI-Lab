'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

// 환율 정보: 1 USD = 1,380 KRW (기준일: 2026년 6월 1일, 한국은행 고시)
const EXCHANGE_RATE = 1380;

interface Subscription {
  id: string;
  plan: 'PRO' | 'ENTERPRISE';
  paymentId?: string;
  paymentStatus: 'pending' | 'completed' | 'rejected' | 'cancelled' | 'refunded';
  amount?: number;
  createdAt: string;
  startedAt?: string | null;
  approvedAt?: string | null;
  expiresAt?: string | null;
  cancelledAt?: string | null;
}

interface UsageStats {
  assetCount: number;
  assetLimit: number;
  scanCount: number;
  scanLimit: number;
}

const PAYPAL_LINKS: Record<string, string> = {
  PRO: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
  ENTERPRISE: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
};

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    wonPrice: '₩0',
    period: '영구 무료',
    highlight: false,
    features: [
      { ok: true, text: '자산등록 (1개)' },
      { ok: true, text: 'AI 서버진단 (1회)' },
      { ok: true, text: '대시보드' },
      { ok: true, text: '진단 & 보고서' },
      { ok: true, text: '위협분석' },
      { ok: true, text: '공지사항' },
      { ok: true, text: '문의사항' },
    ],
  },
  {
    name: 'Pro',
    price: '$69',
    wonPrice: `₩${Math.round(69 * EXCHANGE_RATE).toLocaleString()}`,
    annualPrice: `₩${Math.round(69 * EXCHANGE_RATE * 12 * 0.8).toLocaleString()}`,
    period: '/ 월',
    highlight: true,
    features: [
      { ok: true, text: '자산등록 (무제한)' },
      { ok: true, text: 'AI 서버진단 (무제한)' },
      { ok: true, text: '대시보드' },
      { ok: true, text: '진단 & 보고서' },
      { ok: true, text: '위협분석' },
      { ok: true, text: '갭분석 & 운영명세서' },
      { ok: true, text: '공지사항' },
      { ok: true, text: '문의사항' },
    ],
  },
  {
    name: 'Enterprise',
    price: '$499',
    wonPrice: `₩${Math.round(499 * EXCHANGE_RATE).toLocaleString()}`,
    annualPrice: `₩${Math.round(499 * EXCHANGE_RATE * 12 * 0.8).toLocaleString()}`,
    period: '/ 월',
    highlight: false,
    features: [
      { ok: true, text: '자산등록 (무제한)' },
      { ok: true, text: 'AI 서버진단 (무제한)' },
      { ok: true, text: '대시보드' },
      { ok: true, text: '진단 & 보고서' },
      { ok: true, text: '위협분석' },
      { ok: true, text: '갭분석 & 운영명세서' },
      { ok: true, text: '공지사항' },
      { ok: true, text: '문의사항' },
      { ok: true, text: '보안전문가 컨설팅' },
      { ok: true, text: '365일 24시간 기술지원 서비스' },
    ],
  },
];

const PLAN_USAGE_LIMITS: Record<string, { assets: number; scans: number }> = {
  FREE: { assets: 1, scans: 1 },
  PRO: { assets: 9999, scans: 9999 },
  ENTERPRISE: { assets: 9999, scans: 9999 },
};

const PLAN_LABELS: Record<string, string> = {
  FREE: 'Free',
  PRO: 'Pro',
  ENTERPRISE: 'Enterprise',
};

const PLAN_STYLES: Record<string, { bg: string; text: string; border: string; badge: string }> = {
  FREE: { bg: 'bg-slate-900/50', text: 'text-white', border: 'border-slate-700', badge: 'bg-slate-700 text-slate-300' },
  PRO: { bg: 'bg-cyan-900/20', text: 'text-white', border: 'border-cyan-700/40', badge: 'bg-cyan-900/50 text-cyan-400' },
  ENTERPRISE: { bg: 'bg-amber-900/20', text: 'text-white', border: 'border-amber-700/40', badge: 'bg-amber-900/50 text-amber-400' },
};

const PLAN_GRADIENT: Record<string, string> = {
  FREE: 'from-slate-800 to-slate-900',
  PRO: 'from-cyan-900/30 to-blue-900/30',
  ENTERPRISE: 'from-amber-900/20 to-orange-900/20',
};

interface PlanCTA {
  label: string;
  href?: string;
  disabled: boolean;
  variant: 'primary' | 'outline';
}

export default function Pricing() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [currentPlan, setCurrentPlan] = useState<string>('FREE');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [usage, setUsage] = useState<UsageStats>({ assetCount: 0, assetLimit: 1, scanCount: 0, scanLimit: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingPlan, setPendingPlan] = useState<{ name: string; planKey: 'PRO' | 'ENTERPRISE' } | null>(null);
  const [showPaymentConfirmForm, setShowPaymentConfirmForm] = useState<string | null>(null);
  const [paymentIdInput, setPaymentIdInput] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellingSubId, setCancellingSubId] = useState<string | null>(null);
  const [cancellingPlanName, setCancellingPlanName] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login');
      return;
    }
    setCurrentPlan(session?.user?.plan || 'FREE');
    const limits = PLAN_USAGE_LIMITS[session?.user?.plan || 'FREE'];
    setUsage(prev => ({ ...prev, assetLimit: limits.assets, scanLimit: limits.scans }));
    fetchSubscriptions();
    fetchUsage();
  }, [session, status]);

  const fetchSubscriptions = async () => {
    try {
      const response = await fetch('/api/payments/subscriptions');
      if (response.ok) {
        const { subscriptions } = await response.json();
        setSubscriptions(subscriptions);
      }
    } catch (err) {
      console.error('[Fetch Subscriptions Error]', err);
      setError('구독 정보를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsage = async () => {
    try {
      const [assetRes, scanRes] = await Promise.all([
        fetch('/api/assets'),
        fetch('/api/scan'),
      ]);
      let assetCount = 0;
      let scanCount = 0;
      if (assetRes.ok) {
        const assetData = await assetRes.json();
        assetCount = Array.isArray(assetData) ? assetData.length : (assetData.assets?.length || 0);
      }
      if (scanRes.ok) {
        const scanData = await scanRes.json();
        scanCount = Array.isArray(scanData) ? scanData.length : (scanData.scans?.length || 0);
      }
      setUsage(prev => ({ ...prev, assetCount, scanCount }));
    } catch (error) { console.error("[SilentError]", error); }
  };

  const planNameMap: Record<string, 'PRO' | 'ENTERPRISE'> = {
    Pro: 'PRO',
    Enterprise: 'ENTERPRISE',
  };

  const handleUpgradeClick = async (planName: string) => {
    if (!session?.user.id) {
      router.push('/auth/login');
      return;
    }
    const planKey = planNameMap[planName];
    if (!planKey) {
      setError('유효하지 않은 플랜입니다.');
      return;
    }
    const existingPending = subscriptions.find(
      (s) => s.plan === planKey && s.paymentStatus === 'pending'
    );
    if (existingPending) {
      setPendingPlan({ name: planName, planKey });
      setShowPaymentModal(true);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || '신청 처리 중 오류');
      }
      await fetchSubscriptions();
      setPendingPlan({ name: planName, planKey });
      setShowPaymentModal(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = () => {
    if (!pendingPlan) return;
    window.open(PAYPAL_LINKS[pendingPlan.planKey], '_blank');
    setShowPaymentModal(false);
    setSuccessMessage(
      `${pendingPlan.name} 플랜 결제 페이지가 열렸습니다. PayPal에서 결제를 완료하신 후, 아래 구독 현황에서 [결제 완료하고 인증하기] 버튼을 눌러 거래ID를 입력해주세요.`
    );
  };

  const handleClosePaymentModal = () => {
    setShowPaymentModal(false);
    setPendingPlan(null);
  };

  const handleSubmitPaymentId = async (subscriptionId: string) => {
    if (!paymentIdInput.trim()) {
      setError('PayPal 거래ID를 입력해주세요.');
      return;
    }
    setSubmittingPayment(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submitPaymentId',
          subscriptionId,
          paymentId: paymentIdInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '처리 중 오류');
      setSuccessMessage('결제 정보가 제출되었습니다. 관리자 승인을 기다려주세요.');
      setShowPaymentConfirmForm(null);
      setPaymentIdInput('');
      await fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleCancelRequest = async (subscriptionId: string) => {
    if (!confirm('정말 업그레이드 요청을 취소하시겠습니까?')) return;
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancelRequest', subscriptionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '처리 중 오류');
      setSuccessMessage('업그레이드 요청이 취소되었습니다.');
      await fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCancelSubscription = async () => {
    if (!cancellingSubId) return;
    setSubmittingCancel(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', subscriptionId: cancellingSubId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '처리 중 오류');
      setSuccessMessage('구독이 해지되고 Free 플랜으로 전환되었습니다.');
      setShowCancelModal(false);
      setCancellingSubId(null);
      setCurrentPlan('FREE');
      setUsage(prev => ({ ...prev, assetLimit: PLAN_USAGE_LIMITS.FREE.assets, scanLimit: PLAN_USAGE_LIMITS.FREE.scans }));
      await fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingCancel(false);
    }
  };

  const activeSubscription = subscriptions.find(s => s.paymentStatus === 'completed');

  const getPlanCTA = (planData: typeof PLANS[0]): PlanCTA => {
    if (currentPlan === planData.name) {
      return { label: '✓ 현재 플랜', href: undefined, disabled: true, variant: 'outline' };
    }
    const isPro = planData.name === 'Pro';
    const isEnter = planData.name === 'Enterprise';
    if (currentPlan === 'FREE') {
      return {
        label: isPro ? 'PayPal로 Pro 결제' : isEnter ? 'PayPal로 Enterprise 결제' : planData.name,
        href: undefined,
        disabled: false,
        variant: isPro ? 'primary' : 'outline',
      };
    }
    if (currentPlan === 'PRO' && isEnter) {
      return {
        label: 'PayPal로 Enterprise 업그레이드',
        href: undefined,
        disabled: false,
        variant: 'primary',
      };
    }
    if (currentPlan === 'ENTERPRISE' && planData.name === 'Free') {
      return { label: 'Free 전환 문의', href: '/inquiry', disabled: false, variant: 'outline' };
    }
    return { label: '플랜 변경 문의', href: '/inquiry', disabled: false, variant: 'outline' };
  };

  const getStatusBadge = (status?: string) => {
    if (!status || status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          활성
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
          승인 대기
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-300 border border-red-500/30">
          거절됨
        </span>
      );
    }
    if (status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-500/20 text-slate-400 border border-slate-500/30">
          해지됨
        </span>
      );
    }
    if (status === 'refunded') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
          환불됨
        </span>
      );
    }
    return null;
  };

  const renderUpgradeButton = (plan: typeof PLANS[0]) => {
    const cta = getPlanCTA(plan);
    if (cta.disabled) {
      return <Button variant={cta.variant} disabled className="w-full">{cta.label}</Button>;
    }
    if (cta.href) {
      return (
        <a href={cta.href} target="_blank" rel="noopener noreferrer">
          <Button variant={cta.variant} className="w-full">{cta.label}</Button>
        </a>
      );
    }
    return (
      <Button
        onClick={() => handleUpgradeClick(plan.name)}
        variant={cta.variant === 'primary' ? 'primary' : cta.variant}
        className="w-full"
        isLoading={loading}
      >
        {cta.label}
      </Button>
    );
  };

  const planStyle = PLAN_STYLES[currentPlan] || PLAN_STYLES.FREE;

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 space-y-10">
      {/* 헤더 */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-3">요금제 선택</h1>
        <p className="text-slate-400 text-lg">
          우리 회사 규모에 맞는 플랜으로 완벽한 보안 감사를 시작하세요.
        </p>
      </div>

      {/* 현재 플랜 상태 카드 */}
      <div className={`bg-gradient-to-r ${PLAN_GRADIENT[currentPlan]} border ${planStyle.border} rounded-xl p-6`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-xl ${planStyle.badge} flex items-center justify-center text-lg font-bold`}>
              {currentPlan === 'FREE' ? 'F' : currentPlan === 'PRO' ? 'P' : 'E'}
            </div>
            <div>
              <p className="text-sm text-slate-400">현재 플랜</p>
              <p className="text-2xl font-bold text-white">{PLAN_LABELS[currentPlan] || currentPlan}</p>
              {currentPlan === 'FREE' ? (
                <p className="text-xs text-slate-500 mt-0.5">무료 플랜 사용 중</p>
              ) : activeSubscription ? (
                <p className="text-xs text-emerald-400 mt-0.5">
                  {activeSubscription.expiresAt
                    ? `만료일: ${new Date(activeSubscription.expiresAt).toLocaleDateString('ko-KR')}`
                    : '구독 활성'}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {currentPlan !== 'FREE' && activeSubscription && (
              <Button
                variant="outline"
                className="text-xs h-9"
                onClick={() => {
                  setCancellingSubId(activeSubscription.id);
                  setCancellingPlanName(PLAN_LABELS[currentPlan] || currentPlan);
                  setShowCancelModal(true);
                }}
              >
                구독 해지
              </Button>
            )}
            {currentPlan === 'FREE' && (
              <Button
                variant="primary"
                className="text-xs h-9"
                onClick={() => handleUpgradeClick('Pro')}
              >
                Pro 업그레이드
              </Button>
            )}
          </div>
        </div>

        {/* 사용량 표시 (Free에만) */}
        {currentPlan === 'FREE' && (
          <div className="grid grid-cols-2 gap-4 mt-5 pt-5 border-t border-slate-700/50">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">자산 등록</span>
                <span className={`${usage.assetCount >= usage.assetLimit ? 'text-red-400' : 'text-slate-300'}`}>
                  {usage.assetCount} / {usage.assetLimit === 9999 ? '무제한' : usage.assetLimit}
                </span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    usage.assetCount >= usage.assetLimit ? 'bg-red-500' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${Math.min(100, (usage.assetCount / usage.assetLimit) * 100)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">진단 횟수</span>
                <span className={`${usage.scanCount >= usage.scanLimit ? 'text-red-400' : 'text-slate-300'}`}>
                  {usage.scanCount} / {usage.scanLimit === 9999 ? '무제한' : usage.scanLimit}
                </span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    usage.scanCount >= usage.scanLimit ? 'bg-red-500' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${Math.min(100, (usage.scanCount / usage.scanLimit) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="bg-red-500/15 border border-red-500/25 rounded-xl p-4 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* 성공 메시지 */}
      {successMessage && (
        <div className="bg-emerald-500/15 border border-emerald-500/25 rounded-xl p-4 text-emerald-300 text-sm">
          {successMessage}
        </div>
      )}

      {/* 플랜 카드 그리드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {PLANS.map((plan, i) => {
          const isCurrent = currentPlan === plan.name;
          return (
            <div
              key={i}
              className={`relative flex flex-col bg-gradient-to-b from-slate-800/80 to-slate-900/80 rounded-xl border-2 p-6 transition-all duration-200 ${
                isCurrent
                  ? 'border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
                  : plan.highlight
                    ? 'border-cyan-500/30 scale-[1.02] shadow-xl'
                    : 'border-slate-700/50 hover:border-slate-600'
              }`}
            >
              {/* 인기 플랜 뱃지 */}
              {plan.highlight && !isCurrent && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-[11px] font-bold px-4 py-1.5 rounded-full whitespace-nowrap shadow-lg shadow-cyan-500/30">
                  가장 인기
                </div>
              )}

              {/* 현재 플랜 뱃지 */}
              {isCurrent && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[11px] font-bold px-4 py-1.5 rounded-full whitespace-nowrap shadow-lg shadow-emerald-500/30">
                  현재 사용 중
                </div>
              )}

              {/* 플랜명 */}
              <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>

              {/* 가격 */}
              <div className="mb-1">
                <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                <span className="text-slate-400 ml-1 text-sm">{plan.period}</span>
              </div>
              <div className="text-sm text-slate-500 mb-1">
                (환율 적용 약 {plan.wonPrice}/월)
              </div>
              {plan.price !== '$0' && (
                <p className="text-[10px] text-slate-600 mb-3">* 기준일: 2026-06-01 (USD/KRW 1,380)</p>
              )}

              {/* 연간 결제 할인 정보 */}
              {(plan as any).annualPrice && (
                <div className="bg-green-900/20 border border-green-700/30 rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-green-400 font-medium">연간 결제 시</span>
                    <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded-full font-bold">20% 할인</span>
                  </div>
                  <p className="text-sm font-bold text-green-300 mt-1">{(plan as any).annualPrice}/년</p>
                  <p className="text-[10px] text-green-500/70">월 기준 {(plan as any).wonPrice} × 12개월의 80%</p>
                </div>
              )}

              {/* PayPal 결제 뱃지 (Pro/Enterprise 만) */}
              {(plan.name === 'Pro' || plan.name === 'Enterprise') && (
                <div className="flex items-center gap-1.5 mb-5 px-3 py-1.5 bg-blue-900/20 border border-blue-700/30 rounded-lg">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#009CDF">
                    <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.972.382-1.053.9l-1.12 7.106z"/>
                  </svg>
                  <span className="text-[10px] font-medium text-blue-300">PayPal로 안전하게 결제</span>
                </div>
              )}

              {/* 기능 목록 */}
              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((f, j) => (
                  <li
                    key={j}
                    className={`flex items-start text-sm ${f.ok ? 'text-slate-300' : 'text-slate-600'}`}
                  >
                    <span className={`mr-2 font-bold ${f.ok ? 'text-cyan-400' : 'text-slate-600'}`}>
                      {f.ok ? '✓' : '✗'}
                    </span>
                    {f.text}
                  </li>
                ))}
              </ul>

              {/* 버튼 */}
              {renderUpgradeButton(plan)}
            </div>
          );
        })}
      </div>

      {/* 구독 현황 */}
      {subscriptions.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-white mb-3">구독 현황</h3>
          {subscriptions.map((sub) => (
            <div key={sub.id} className="py-3 border-b border-slate-700/50 last:border-0">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-white text-base">
                  {sub.plan === 'PRO' ? 'Pro' : 'Enterprise'}
                </span>
                {getStatusBadge(sub.paymentStatus)}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
                <span>신청일: {new Date(sub.createdAt).toLocaleDateString('ko-KR')}</span>
                {sub.approvedAt && <span>승인일: {new Date(sub.approvedAt).toLocaleDateString('ko-KR')}</span>}
                {sub.startedAt && <span>시작일: {new Date(sub.startedAt).toLocaleDateString('ko-KR')}</span>}
                {sub.expiresAt && <span>만료일: {new Date(sub.expiresAt).toLocaleDateString('ko-KR')}</span>}
                {sub.cancelledAt && <span>해지일: {new Date(sub.cancelledAt).toLocaleDateString('ko-KR')}</span>}
                {sub.amount && <span>금액: ${sub.amount}/월</span>}
              </div>

              {/* 대기 중인 구독 */}
              {sub.paymentStatus === 'pending' && (
                <div className="mt-2 space-y-2">
                  {sub.paymentId ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-green-900/30 text-green-300 border border-green-700/50">
                        ✅ 결제 증빙 제출됨 (거래ID: {sub.paymentId})
                      </span>
                      <span className="text-[10px] text-amber-400">관리자 승인 대기 중</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={PAYPAL_LINKS[sub.plan]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition"
                        >
                          PayPal 결제하기
                        </a>
                        <button
                          onClick={() => {
                            setShowPaymentConfirmForm(showPaymentConfirmForm === sub.id ? null : sub.id);
                            setPaymentIdInput('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition"
                        >
                          결제 완료하고 인증하기
                        </button>
                        <button
                          onClick={() => handleCancelRequest(sub.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition"
                        >
                          요청 취소
                        </button>
                      </div>
                      {showPaymentConfirmForm === sub.id && (
                        <div className="flex items-center gap-2 mt-1">
                          <input
                            type="text"
                            value={paymentIdInput}
                            onChange={(e) => setPaymentIdInput(e.target.value)}
                            placeholder="PayPal 거래 ID를 입력하세요"
                            className="flex-1 bg-[#080B11] border border-slate-600 rounded px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500"
                          />
                          <button
                            onClick={() => handleSubmitPaymentId(sub.id)}
                            disabled={submittingPayment || !paymentIdInput.trim()}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
                          >
                            {submittingPayment ? '처리중...' : '확인'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 활성 구독 */}
              {sub.paymentStatus === 'completed' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setCancellingSubId(sub.id);
                      setCancellingPlanName(sub.plan === 'PRO' ? 'Pro' : 'Enterprise');
                      setShowCancelModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition"
                  >
                    구독 해지
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 결제 내역 (billing history) */}
      {subscriptions.filter(s => s.paymentStatus !== 'pending').length > 0 && (
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-white mb-3">결제 내역</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-slate-500 uppercase bg-slate-800/50 border-b border-slate-700">
                <tr>
                  <th className="px-3 py-2">날짜</th>
                  <th className="px-3 py-2">플랜</th>
                  <th className="px-3 py-2">금액</th>
                  <th className="px-3 py-2">상태</th>
                  <th className="px-3 py-2">거래ID</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions
                  .filter(s => s.paymentStatus !== 'pending')
                  .map((sub) => (
                    <tr key={sub.id} className="border-b border-slate-700/30 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                        {new Date(sub.createdAt).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="px-3 py-2 font-medium text-white">
                        {sub.plan === 'PRO' ? 'Pro' : 'Enterprise'}
                      </td>
                      <td className="px-3 py-2 text-slate-300">
                        {sub.amount ? `$${sub.amount}` : '-'}
                      </td>
                      <td className="px-3 py-2">{getStatusBadge(sub.paymentStatus)}</td>
                      <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">
                        {sub.paymentId || '-'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 이용 흐름 안내 */}
      <div className="bg-gradient-to-b from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-xl p-8">
        <h3 className="text-lg font-bold text-white mb-4 text-center">CERT SecurityAI Lab 이용 흐름</h3>
        <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
          {['자산선택', '스크립트 다운로드', '실행 후 결과 업로드', 'AI 분석', '보고서'].map((step, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-4 py-2 rounded-lg font-medium">
                {step}
              </div>
              {i < 4 && <span className="text-cyan-400 text-xl">→</span>}
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-slate-400 mt-6 max-w-2xl mx-auto leading-relaxed">
          담당자가 보안 진단 스크립트를 다운로드하여 대상 시스템에서 실행한 후,
          결과 텍스트를 업로드하면 AI 가 분석하여 취약점과 조치 방안을 제공합니다.
          운영명세서와 Gap 분석은 이용자가 서비스에서 직접 현황을 입력하면
          저장 및 통계 분석하여 맞춤형 보고서로 제공합니다.
        </p>
      </div>

      {/* 맞춤형 견적 */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 border border-cyan-500/20 rounded-xl p-8 text-center">
        <h3 className="text-lg font-bold text-white mb-2">맞춤형 견적이 필요하신가요?</h3>
        <p className="text-slate-400 mb-6 max-w-xl mx-auto leading-relaxed">
          대규모 조직 또는 특수 요구사항이 있으시면 문의해주세요. 전담 매니저가 맞춤형 솔루션을 제안해드립니다.
        </p>
        <a href="/inquiry">
          <Button variant="primary" className="px-8">문의하기</Button>
        </a>
      </div>

      {/* 결제 모달 */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">결제 확인</h3>
            <div className="space-y-4">
              <div className="text-sm text-white">
                {pendingPlan?.name && (
                  <>
                    <p className="mb-2">선택 플랜: <span className="font-semibold">{pendingPlan.name}</span></p>
                    <p className="mb-2">
                      결제 금액:
                      <span className="font-semibold text-cyan-400">
                        {pendingPlan.name === 'Pro' ? '$69/월' : '$499/월'}
                      </span>
                    </p>
                    <p className="text-sm text-slate-400">
                      결제를 진행하시려면 아래 버튼을 클릭해주세요.
                    </p>
                  </>
                )}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={handleClosePaymentModal}>
                  취소
                </Button>
                <Button variant="primary" className="flex-1" onClick={handlePayNow}>
                  PayPal로 결제하기
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 구독 해지 모달 */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">구독 해지</h3>
              <p className="text-sm text-slate-400">
                <strong className="text-white">{cancellingPlanName}</strong> 플랜 구독을 해지하면
                Free 플랜으로 전환되며, 프리미엄 기능을 더 이상 사용할 수 없습니다.
              </p>
            </div>
            <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-4 mb-6 space-y-2">
              <p className="text-xs text-slate-400">해지 후 변경사항:</p>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">자산 등록</span>
                <span className="text-red-400">무제한 → 1개</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">진단 횟수</span>
                <span className="text-red-400">무제한 → 1회</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">보고서 / Gap 분석</span>
                <span className="text-red-400">사용 불가</span>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowCancelModal(false)}>
                취소
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                isLoading={submittingCancel}
                onClick={handleCancelSubscription}
              >
                해지 확인
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

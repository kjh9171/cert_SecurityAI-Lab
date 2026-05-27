'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/(app)/ui/Button';

const EXCHANGE_RATE = 1380;

interface Subscription {
  id: string;
  plan: 'PRO' | 'ENTERPRISE';
  paymentStatus: 'pending' | 'completed' | 'rejected';
  amount?: number;
  createdAt: string;
}

const plans = [
  {
    name: 'Free',
    price: '$0',
    wonPrice: '₩0',
    period: '영구 무료',
    highlight: false,
    features: [
      { ok: true, text: '자산 등록 1 개' },
      { ok: true, text: '스크립트 진단 1 회' },
      { ok: true, text: 'AI 분석 1 회' },
      { ok: true, text: '기본 대시보드' },
      { ok: false, text: 'ISMS-P Gap 분석' },
      { ok: false, text: '운영명세서 관리' },
      { ok: false, text: '보고서 서비스 (PDF)' },
    ],
  },
  {
    name: 'Pro',
    price: '$69',
    wonPrice: `₩${Math.round(69 * EXCHANGE_RATE).toLocaleString()}`,
    period: '/ 월',
    highlight: true,
    features: [
      { ok: true, text: '자산 등록 무제한' },
      { ok: true, text: '스크립트 진단 무제한' },
      { ok: true, text: 'AI 분석 무제한' },
      { ok: true, text: '기본 대시보드' },
      { ok: true, text: '조치 가이드 전체' },
      { ok: true, text: '팀 협업 (최대 3 인)' },
      { ok: true, text: '정기 진단 예약' },
      { ok: false, text: '보고서 서비스 (PDF)' },
      { ok: false, text: 'ISMS-P Gap 분석' },
      { ok: false, text: '운영명세서 관리' },
      { ok: false, text: '전문가 컨설팅' },
    ],
  },
  {
    name: 'Enterprise',
    price: '$499',
    wonPrice: `₩${Math.round(499 * EXCHANGE_RATE).toLocaleString()}`,
    period: '/ 월',
    highlight: false,
    features: [
      { ok: true, text: 'Pro 플랜 전체 기능' },
      { ok: true, text: '보고서 서비스 (PDF)' },
      { ok: true, text: 'ISMS-P Gap 분석' },
      { ok: true, text: '운영명세서 관리' },
      { ok: true, text: '정보보안전문가 컨설팅' },
      { ok: true, text: '365 일/24 시간 기술지원' },
      { ok: true, text: '화이트라벨 리포트' },
      { ok: true, text: '사용자 무제한' },
      { ok: true, text: '전담 매니저 배정' },
    ],
  },
];

interface PlanCTA {
  label: string;
  href?: string;
  disabled: boolean;
  variant: 'primary' | 'secondary' | 'outline';
}

export default function Pricing() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [currentPlan, setCurrentPlan] = useState<string>('FREE');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login');
      return;
    }

    // Get user plan from session or default to FREE
    setCurrentPlan(session?.user?.plan || 'FREE');

    // Fetch subscriptions on mount
    fetchSubscriptions();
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

  const planNameMap: Record<string, 'PRO' | 'ENTERPRISE'> = {
    Pro: 'PRO',
    Enterprise: 'ENTERPRISE',
  };

  const handleUpgradeRequest = async (planName: string) => {
    if (!session?.user.id) {
      router.push('/auth/login');
      return;
    }

    const plan = planNameMap[planName];
    if (!plan) {
      setError('유효하지 않은 플랜입니다.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || '신청 처리 중 오류가 발생했습니다.');
      }

      const { subscription, paypalUrl, message } = await response.json();

      // Open PayPal in new tab
      window.open(paypalUrl, '_blank');

      // Show success message
      alert(message || '업그레이드 신청이 완료되었습니다. 결제 후 관리자 승인이 필요합니다.');

      // Refresh subscriptions list to show new pending status
      await fetchSubscriptions();
    } catch (err: any) {
      console.error('[Upgrade Request Error]', err);
      setError(err.message || '신청 처리 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const getPlanCTA = (planData: typeof plans[0]): PlanCTA => {
    if (currentPlan === planData.name) {
      return { label: '현재 플랜', href: undefined, disabled: true, variant: 'outline' };
    }

    const isPro = planData.name === 'Pro';
    const isEnter = planData.name === 'Enterprise';

    if (currentPlan === 'FREE') {
      return {
        label: isPro ? '프로로 업그레이드' : isEnter ? '엔터프라이즈 구매' : planData.name,
        href: undefined,
        disabled: false,
        variant: isPro ? 'primary' : 'secondary',
      };
    }

    if (currentPlan === 'PRO' && isEnter) {
      return {
        label: '엔터프라이즈 구매',
        href: undefined,
        disabled: false,
        variant: 'secondary',
      };
    }

    return { label: '문의하기', href: '/inquiry', disabled: false, variant: 'outline' };
  };

  const getStatusBadge = (status?: string) => {
    if (!status || status === 'completed') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">완료됨</span>;
    }
    if (status === 'pending') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">승인 대기 중</span>;
    }
    if (status === 'rejected') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">거절됨</span>;
    }
    return null;
  };

  const renderUpgradeButton = (plan: typeof plans[0]) => {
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
        onClick={() => handleUpgradeRequest(plan.name)}
        variant={cta.variant === 'primary' ? 'primary' : cta.variant}
        className="w-full"
        isLoading={loading}
      >
        {cta.label}
      </Button>
    );
  };

  return (
    <div className="max-w-5xl mx-auto py-10 space-y-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-brand-primary mb-3">요금제 선택</h1>
        <p className="text-text-secondary text-lg">
          우리 회사 규모에 맞는 플랜으로 완벽한 보안 감사를 시작하세요.
        </p>
      </div>

      {/* Error / Success Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Subscription Status Banner */}
      {subscriptions.length > 0 && (
        <div className="bg-brand-accent/10 border border-brand-accent/20 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">구독 현황</h3>
          {subscriptions.map((sub) => (
            <div key={sub.id} className="flex items-center justify-between py-2 border-b last:border-0">
              <span className="font-medium">{sub.plan === 'PRO' ? 'Pro' : sub.plan === 'ENTERPRISE' ? 'Enterprise' : ''}</span>
              {getStatusBadge(sub.paymentStatus)}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
        {plans.map((plan, i) => (
          <div
            key={i}
            className={`relative flex flex-col bg-white rounded-xl border-2 shadow-sm p-8 ${
              plan.highlight
                ? 'border-brand-accent scale-105 shadow-xl'
                : 'border-gray-200'
            }`}
          >
            {plan.highlight && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-brand-accent text-white text-xs font-bold px-4 py-1.5 rounded-full whitespace-nowrap">
                가장 인기
              </div>
            )}

            <h3 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h3>
            <div className="mb-1">
              <span className="text-4xl font-extrabold text-brand-primary">{plan.price}</span>
              <span className="text-gray-500 ml-1">{plan.period}</span>
            </div>
            <div className="text-sm text-gray-500 mb-6">
              (환율 적용 약 {plan.wonPrice}/월)
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {plan.features.map((f, j) => (
                <li
                  key={j}
                  className={`flex items-start text-sm ${f.ok ? 'text-gray-700' : 'text-gray-400'}`}
                >
                  <span className={`mr-2 font-bold ${f.ok ? 'text-brand-accent' : 'text-gray-300'}`}>
                    {f.ok ? '✓' : '✗'}
                  </span>
                  {f.text}
                </li>
              ))}
            </ul>

            {renderUpgradeButton(plan)}
          </div>
        ))}
      </div>

      {/* 핵심 흐름 */}
      <div className="bg-white border border-gray-100 rounded-xl p-8">
        <h3 className="text-lg font-bold text-brand-primary mb-4 text-center">SecuAudit 이용 흐름</h3>
        <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
          {['자산선택', '스크립트 다운로드', '실행 후 결과 업로드', 'AI 분석', '보고서'].map((step, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="bg-brand-primary text-white px-4 py-2 rounded-lg font-medium">
                {step}
              </div>
              {i < 4 && <span className="text-brand-accent text-xl">→</span>}
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-gray-600 mt-6 max-w-2xl mx-auto leading-relaxed">
          담당자가 보안 진단 스크립트를 다운로드하여 대상 시스템에서 실행한 후,
          결과 텍스트를 업로드하면 AI 가 분석하여 취약점과 조치 방안을 제공합니다.
          운영명세서와 Gap 분석은 이용자가 서비스에서 직접 현황을 입력하면
          저장 및 통계 분석하여 맞춤형 보고서로 제공합니다.
        </p>
      </div>

      <div className="text-center bg-white border border-gray-100 rounded-xl p-8">
        <h3 className="text-lg font-bold text-brand-primary mb-2">맞춤형 견적이 필요하신가요?</h3>
        <p className="text-gray-600 mb-4">
          대규모 조직 또는 특수 요구사항이 있으시면 문의해주세요.
        </p>
      </div>
    </div>
  );
}

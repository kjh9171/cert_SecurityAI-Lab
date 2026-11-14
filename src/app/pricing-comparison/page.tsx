'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { PRICING, formatPlanPrice, type PlanType } from '@/lib/pricing';
import toast from 'react-hot-toast';

interface ExchangeRateInfo { rate: number; date: string; source: string; }

type PaymentState = 'idle' | 'creating' | 'awaiting' | 'capturing' | 'success' | 'cancelled' | 'error';

function PricingComparisonInner() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const showNavbar = pathname !== '/pricing';
  const [userPlan, setUserPlan] = useState<PlanType>('FREE');
  const [exchangeRate, setExchangeRate] = useState<ExchangeRateInfo | null>(null);
  const [rateLoading, setRateLoading] = useState(true);
  const isAuthenticated = !!session?.user;
  const [paymentState, setPaymentState] = useState<PaymentState>('idle');
  const [paymentMessage, setPaymentMessage] = useState('');
  const [receiptId, setReceiptId] = useState('');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const p = (session?.user?.plan || 'FREE').toUpperCase();
    if (p === 'PRO' || p === 'ENTERPRISE') setUserPlan(p);
    else setUserPlan('FREE');
  }, [session]);

  useEffect(() => {
    fetch('/api/exchange-rate')
      .then((r) => r.json())
      .then((data: ExchangeRateInfo) => { setExchangeRate(data); setRateLoading(false); })
      .catch(() => { setExchangeRate({ rate: 1380, date: new Date().toISOString().slice(0, 10), source: '기준 환율 (API 조회 실패)' }); setRateLoading(false); });
  }, []);

  // PayPal 결제 후 리턴 처리
  useEffect(() => {
    const payment = searchParams?.get('payment');
    const subscriptionId = searchParams?.get('subscriptionId');
    if (!payment) return;
    if (payment === 'cancelled') {
      setPaymentState('cancelled');
      setPaymentMessage('결제가 취소되었습니다. 언제든지 다시 시도할 수 있습니다.');
      return;
    }
    if (payment === 'success' && subscriptionId) {
      (async () => {
        setPaymentState('capturing');
        setPaymentMessage('결제 확인 중입니다. 잠시만 기다려주세요...');
        try {
          // 1) Orders v2 흐름: 서버 캡처 시도 (orderId는 subscription.paymentId에 저장됨)
          const subRes = await fetch('/api/payments/subscriptions');
          const subData = subRes.ok ? await subRes.json().catch(() => ({})) : {};
          const sub = (subData.subscriptions || []).find((s: any) => s.id === subscriptionId);
          const orderId = sub?.paymentId;
          if (orderId && typeof orderId === 'string' && !orderId.startsWith('CAPTURE-')) {
            const capRes = await fetch('/api/payments/paypal/capture', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orderId }),
            });
            const capData = await capRes.json().catch(() => ({}));
            if (capRes.ok) {
              setPaymentState('success');
              setPaymentMessage(capData.message || '결제가 완료되어 플랜이 활성화되었습니다.');
              toast.success(capData.message || '결제 완료!');
              try { (window as any).__nextauth_update?.(); } catch {}
              return;
            }
            // capture 실패 (이미 웹훅이 처리했거나 미완료) → confirm으로 폴백
          }

          // 2) Fallback: confirm endpoint (verifyCapture + activate)
          const res = await fetch('/api/payments/subscriptions/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscriptionId }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            setPaymentState('success');
            setPaymentMessage(data.message || '결제가 확인되어 플랜이 활성화되었습니다.');
            toast.success(data.message || '결제 완료!');
            try { (window as any).__nextauth_update?.(); } catch {}
          } else {
            setPaymentState('awaiting');
            setPaymentMessage(data.message || '결제가 아직 확인되지 않았습니다. 잠시 후 다시 시도하거나 결제 거래ID를 직접 입력해주세요.');
            if (data.reason === 'AMOUNT_MISMATCH') toast.error('결제 금액이 요금제 가격과 일치하지 않습니다.');
          }
        } catch {
          setPaymentState('error');
          setPaymentMessage('결제 확인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
        }
      })();
    }
  }, [searchParams]);

  const rate = exchangeRate?.rate ?? 1380;
  const rateDate = exchangeRate?.date ?? '';
  const rateSource = exchangeRate?.source ?? '';
  const formatWon = (usd: number) => `₩${Math.round(usd * rate).toLocaleString()}`;
  const formatLimit = (n: number, unit: string) => (Number.isFinite(n) ? `${n}${unit}` : '무제한');

  const tiers = [PRICING.FREE, PRICING.PRO, PRICING.ENTERPRISE];
  const comparisonRows = [
    { feature: '자산 등록', free: formatLimit(PRICING.FREE.limits.maxAssets, '개'), pro: formatLimit(PRICING.PRO.limits.maxAssets, '개'), ent: formatLimit(PRICING.ENTERPRISE.limits.maxAssets, '개'), plan: 'FREE' as PlanType },
    { feature: '월 진단 업로드/AI 분석', free: formatLimit(PRICING.FREE.limits.monthlyScans, '회'), pro: formatLimit(PRICING.PRO.limits.monthlyScans, '회'), ent: formatLimit(PRICING.ENTERPRISE.limits.monthlyScans, '회'), plan: 'FREE' as PlanType },
    { feature: '기본 대시보드', free: '✓', pro: '✓', ent: '✓', plan: 'FREE' as PlanType },
    { feature: '진단 결과 상세 관리', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' as PlanType },
    { feature: '취약점 조치 상태 관리', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' as PlanType },
    { feature: '보고서 서비스 (PDF)', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' as PlanType },
    { feature: 'ISMS-P Gap 분석', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' as PlanType },
    { feature: '운영명세서 관리', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' as PlanType },
    { feature: '위험분석', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' as PlanType },
    { feature: '팀 협업', free: '✗', pro: `최대 ${PRICING.PRO.limits.maxTeamMembers}인`, ent: '맞춤/확장', plan: 'PRO' as PlanType },
    { feature: '전담 지원/맞춤 컨설팅', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' as PlanType },
  ];
  const isFeatureAvailable = (requiredPlan: PlanType) => {
    if (!isAuthenticated) return false;
    const planOrder: PlanType[] = ['FREE', 'PRO', 'ENTERPRISE'];
    return planOrder.indexOf(userPlan) >= planOrder.indexOf(requiredPlan);
  };

  const handleUpgrade = async (plan: PlanType) => {
    if (!isAuthenticated) {
      window.location.href = `/auth/login?callbackUrl=${encodeURIComponent('/pricing')}`;
      return;
    }
    setPaymentState('creating');
    setPaymentMessage('');
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPaymentState('error');
        setPaymentMessage(data.message || '업그레이드 신청에 실패했습니다.');
        toast.error(data.message || '업그레이드 신청에 실패했습니다.');
        return;
      }
      if (data.paypalUrl && typeof data.paypalUrl === 'string') {
        setPaymentState('awaiting');
        setPaymentMessage(
          data.paymentMode === 'order'
            ? 'PayPal 결제를 완료해주세요. 결제 완료 후 자동으로 플랜이 활성화됩니다.'
            : 'PayPal 결제를 완료한 뒤 아래에 거래ID를 입력해주세요.',
        );
        window.open(data.paypalUrl, '_blank', 'noopener,noreferrer');
      } else {
        setPaymentState('awaiting');
        setPaymentMessage(data.message || '업그레이드 요청이 접수되었습니다. 관리자 안내를 따라 진행해주세요.');
        toast.success(data.message || '업그레이드 요청이 접수되었습니다.');
      }
    } catch {
      setPaymentState('error');
      setPaymentMessage('업그레이드 처리 중 오류가 발생했습니다.');
      toast.error('업그레이드 처리 중 오류가 발생했습니다.');
    }
  };

  const handleConfirmReceipt = async () => {
    setConfirming(true);
    try {
      const res = await fetch('/api/payments/subscriptions/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: receiptId.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPaymentState('success');
        setPaymentMessage(data.message || '결제가 확인되어 플랜이 활성화되었습니다.');
        toast.success(data.message || '결제 확인 완료!');
        setReceiptId('');
      } else {
        setPaymentState('awaiting');
        setPaymentMessage(data.message || '결제 확인에 실패했습니다.');
        toast.error(data.message || '결제 확인에 실패했습니다.');
      }
    } catch {
      setPaymentState('error');
      setPaymentMessage('서버 오류가 발생했습니다.');
    } finally {
      setConfirming(false);
    }
  };

  const getCta = (key: PlanType) => {
    if (key === 'FREE') return { label: '무료로 시작하기', href: '/auth/register', variant: 'outline' as const, external: false, upgrade: false };
    if (key === 'PRO') {
      if (PRICING.PRO.paymentUrl) return { label: 'Pro 업그레이드', href: PRICING.PRO.paymentUrl, variant: 'primary' as const, external: PRICING.PRO.paymentUrl.startsWith('http'), upgrade: false };
      return { label: 'Pro 문의/신청', href: '/contact?plan=PRO', variant: 'primary' as const, external: false, upgrade: false };
    }
    return { label: '영업팀에 문의하기', href: PRICING.ENTERPRISE.paymentUrl || '/contact?plan=ENTERPRISE', variant: 'outline' as const, external: !!PRICING.ENTERPRISE.paymentUrl?.startsWith('http'), upgrade: false };
  };

  const statusBanner = (() => {
    if (paymentState === 'idle') return null;
    const tone =
      paymentState === 'success' ? 'emerald'
        : paymentState === 'cancelled' ? 'amber'
        : paymentState === 'error' ? 'red'
        : 'cyan';
    const toneClasses: Record<string, string> = {
      emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300',
      amber: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
      red: 'bg-red-500/10 border-red-500/20 text-red-300',
      cyan: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300',
    };
    const spinner = paymentState === 'creating' || paymentState === 'capturing';
    return (
      <div className={`rounded-xl border p-4 text-sm ${toneClasses[tone]}`}>
        <div className="flex items-center gap-2">
          {spinner && <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
          <span className="font-semibold">{paymentMessage}</span>
        </div>
      </div>
    );
  })();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0A0E1A] via-[#0D1321] to-[#080B11]">
      {showNavbar && <Navbar />}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        <div className="text-center space-y-3">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight bg-gradient-to-b from-white via-cyan-100 to-slate-300 bg-clip-text text-transparent">요금제</h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            서비스 기능과 이용량에 따라 차등화된 플랜으로 필요한 만큼 선택하세요.
            <span className="block text-cyan-300/80 text-base mt-1">무료 체험부터 실무 운영, 조직 확장까지 단계별로 이용할 수 있습니다.</span>
          </p>
          {isAuthenticated && (
            <div className="mt-4 inline-flex items-center px-4 py-2 rounded-full bg-cyan-500/10 text-cyan-400 font-semibold text-sm border border-cyan-500/20">
              현재 플랜: <span className="ml-1 font-bold">{PRICING[userPlan].name}</span>
            </div>
          )}
        </div>

        {statusBanner}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {tiers.map((plan) => {
            const isCurrentPlan = isAuthenticated && userPlan === plan.key;
            const highlight = plan.key === 'PRO';
            const cta = getCta(plan.key);
            const showRate = plan.period === 'month';
            const isUpgradeTarget = isAuthenticated && plan.key !== 'FREE' && plan.key !== userPlan;
            const combinedFeatures = [
              ...plan.features.map((text) => ({ ok: true, text })),
              ...plan.limitations.map((text) => ({ ok: false, text })),
            ];
            return (
              <div
                key={plan.key}
                className={`relative flex flex-col bg-gradient-to-b from-[#111827] to-[#0D1321] rounded-2xl border-2 p-8 transition-transform duration-300 hover:-translate-y-1 hover:shadow-2xl ${
                  highlight ? 'border-cyan-400/60 shadow-xl shadow-cyan-500/10 scale-[1.03] z-10' : 'border-[rgba(255,255,255,0.08)] hover:border-cyan-500/30'
                } ${isCurrentPlan ? 'ring-2 ring-cyan-400/40 shadow-lg shadow-cyan-500/10' : ''}`}
              >
                {highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-xs font-extrabold px-4 py-1.5 rounded-full whitespace-nowrap shadow-lg shadow-cyan-500/30 border border-cyan-300/20">
                    추천 플랜
                  </div>
                )}
                {isCurrentPlan && (
                  <div className="absolute -top-3 right-4 bg-gradient-to-r from-emerald-500 to-teal-400 text-white text-xs font-extrabold px-3 py-1 rounded-full shadow-md shadow-emerald-500/20 border border-emerald-300/20">
                    현재 플랜
                  </div>
                )}
                <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                <p className="text-xs text-slate-400 mb-3 min-h-[32px]">{plan.description}</p>
                <div className="mb-1">
                  <span className="text-4xl font-extrabold text-white">{formatPlanPrice(plan.key)}</span>
                </div>
                {showRate ? (
                  <div className="text-sm text-slate-500 mb-4">
                    (환율 적용 약 {rateLoading ? '₩...' : `${formatWon(plan.priceUsd)}/월`})
                    <span className="block text-[10px] text-slate-600 mt-0.5">
                      * 기준일: {rateDate || '조회 중'} | {rateSource || 'USD/KRW'} | {rateLoading ? '조회 중' : `USD/KRW ${rate.toLocaleString()}`}
                    </span>
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 mb-4">
                    {plan.key === 'FREE' ? '가입 후 바로 이용' : '도입 범위에 따라 맞춤 견적'}
                    <span className="block text-[10px] text-slate-600 mt-0.5">
                      {plan.key === 'ENTERPRISE' ? '문의 접수 후 요구사항에 맞춰 안내' : '핵심 기능을 제한된 범위로 제공'}
                    </span>
                  </div>
                )}
                <ul className="space-y-3 mb-8 flex-1">
                  {combinedFeatures.map((f, j) => (
                    <li key={j} className={`flex items-start text-sm ${f.ok ? 'text-slate-200' : 'text-slate-600'}`}>
                      <span className={`mr-2 font-bold ${f.ok ? 'text-cyan-400' : 'text-slate-600'}`}>{f.ok ? '✓' : '✗'}</span>
                      {f.text}
                    </li>
                  ))}
                </ul>
                {isCurrentPlan ? (
                  <Button variant="outline" className="w-full" disabled>현재 사용 중</Button>
                ) : isUpgradeTarget ? (
                  <Button
                    variant={cta.variant}
                    className="w-full"
                    onClick={() => handleUpgrade(plan.key)}
                    disabled={paymentState === 'creating' || paymentState === 'capturing'}
                  >
                    {paymentState === 'creating' ? '처리 중...' : cta.label}
                  </Button>
                ) : cta.external ? (
                  <a href={cta.href} target="_blank" rel="noopener noreferrer">
                    <Button variant={cta.variant} className="w-full">{cta.label}</Button>
                  </a>
                ) : (
                  <Link href={cta.href}>
                    <Button variant={cta.variant} className="w-full">{cta.label}</Button>
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Receipt submission for pending payments */}
        {isAuthenticated && (
          <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-6 space-y-3">
            <h3 className="text-base font-bold text-white">결제 완료 후 활성화</h3>
            <p className="text-xs text-slate-400">
              PayPal 결제를 완료했다면, 결제 후 자동으로 활성화됩니다 (보통 1분 이내).
              자동 활성화가 안 되면 PayPal 거래ID를 입력해 즉시 검증·활성화할 수 있습니다.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={receiptId}
                onChange={(e) => setReceiptId(e.target.value)}
                placeholder="PayPal 거래ID (Transaction ID)"
                className="flex-1 h-10 px-3 rounded-lg bg-[#0A0E1A] border border-[rgba(0,212,255,0.12)] text-sm text-white placeholder:text-slate-600 focus:border-cyan-500/50 focus:outline-none"
              />
              <Button
                variant="primary"
                onClick={handleConfirmReceipt}
                isLoading={confirming}
                disabled={!receiptId.trim()}
              >
                거래ID로 활성화
              </Button>
            </div>
          </div>
        )}

        <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-4 text-center">
          <p className="text-xs text-amber-400/80">
            결제 수단/링크는 운영 환경 설정에 따라 제공됩니다. 결제 링크가 노출되지 않는 경우 문의를 통해 업그레이드 절차를 안내받을 수 있습니다.
          </p>
        </div>

        <div className="bg-[#0F1629] rounded-xl border border-[rgba(0,212,255,0.12)] overflow-hidden">
          <div className="px-6 py-4 bg-[#0A0E1A] border-b border-[rgba(0,212,255,0.08)] flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">상세 기능/이용 한도 비교</h2>
            {isAuthenticated && <span className="text-xs text-slate-500">✓ 표시는 현재 플랜에서 사용 가능한 기능입니다</span>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(0,212,255,0.08)] bg-[#0A0E1A]">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase">항목</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-slate-400 uppercase">Free</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-cyan-400 uppercase">Pro</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-white uppercase">Enterprise</th>
                  {isAuthenticated && <th className="px-6 py-3 text-center text-xs font-semibold text-emerald-400 uppercase">내 플랜</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(0,212,255,0.06)]">
                {comparisonRows.map((row, i) => {
                  const available = isFeatureAvailable(row.plan);
                  return (
                    <tr key={i} className={`hover:bg-white/[0.03] ${!available && isAuthenticated ? 'bg-white/[0.02]' : ''}`}>
                      <td className="px-6 py-3 font-medium text-slate-200">{row.feature}</td>
                      <td className="px-6 py-3 text-center text-slate-400">{row.free}</td>
                      <td className="px-6 py-3 text-center font-semibold text-cyan-400">{row.pro}</td>
                      <td className="px-6 py-3 text-center font-semibold text-white">{row.ent}</td>
                      {isAuthenticated && (
                        <td className="px-6 py-3 text-center">
                          {available ? <span className="text-emerald-400 font-bold">✓</span> : <span className="text-slate-600">✗</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-8">
          <h3 className="text-lg font-bold text-white mb-4 text-center">CERT SecurityAI Lab 이용 흐름</h3>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
            {['자산선택', '스크립트 다운로드', '실행 후 결과 업로드', 'AI 분석', '보고서/분석'].map((step, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium">{step}</div>
                {i < 4 && <span className="text-cyan-400 text-xl">→</span>}
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-slate-400 mt-6 max-w-2xl mx-auto leading-relaxed">
            대상 시스템 진단 결과를 업로드하면 AI가 취약점과 조치 방안을 분석합니다. 플랜에 따라 자산/진단 한도와 보고서·갭 분석·운영명세서 등 고급 기능 이용 범위가 달라집니다.
          </p>
        </div>

        <div className="text-center bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-8">
          <h3 className="text-lg font-bold text-white mb-2">맞춤형 도입/견적이 필요하신가요?</h3>
          <p className="text-slate-400 mb-4">조직 규모, 자산 수, 운영 방식에 맞춘 Enterprise 구성을 문의해주세요.</p>
          <Link href="/contact"><Button variant="outline">영업팀에 문의하기</Button></Link>
        </div>
      </main>
    </div>
  );
}


export default function PricingComparison() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gradient-to-b from-[#0A0E1A] via-[#0D1321] to-[#080B11] flex items-center justify-center"><div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" /></div>}>
      <PricingComparisonInner />
    </Suspense>
  );
}

'use client';
import { useState, useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from '@/lib/router-navigation';
import { useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/Button';
import Link from '@/lib/router-link';
import { Navbar } from '@/components/layout/Navbar';
import { PRICING, formatPlanPrice, type PlanType } from '@/lib/pricing';
import toast from 'react-hot-toast';

interface ExchangeRateInfo { rate: number; date: string; source: string; }

type PaymentState = 'idle' | 'creating' | 'awaiting' | 'capturing' | 'success' | 'cancelled' | 'error';

interface SubscriptionRow { id: string; paymentId?: string | null }
type NextAuthWindow = Window & { __nextauth_update?: () => void };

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
  const [paypalEnabled, setPaypalEnabled] = useState(false); // PayPal은 설정으로 켠 경우에만 노출

  useEffect(() => { // 로그인 사용자의 결제 수단 조회
    if (!isAuthenticated) return; // 비로그인은 조회하지 않음
    fetch('/api/bank-transfer/info', { credentials: 'include' }) // 서버 설정 확인
      .then((r) => (r.ok ? r.json() : null)) // 실패 시 기본값 유지
      .then((d) => setPaypalEnabled(Boolean(d?.methods?.includes('paypal')))) // 사용 여부 반영
      .catch(() => {}); // 오류 시 계좌이체만
  }, [isAuthenticated]); // 로그인 상태 변화 시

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
          const sub = (subData.subscriptions || []).find((s: SubscriptionRow) => s.id === subscriptionId);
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
              try { (window as NextAuthWindow).__nextauth_update?.(); } catch {}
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
            try { (window as NextAuthWindow).__nextauth_update?.(); } catch {}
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
    if (!paypalEnabled) { // 계좌이체 단계에서는 결제 화면으로 이동
      window.location.href = plan === 'ENTERPRISE' ? '/contact' : '/billing'; // Enterprise는 견적 문의
      return; // PayPal 흐름 중단
    } // 분기 끝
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
      paymentState === 'success'
        ? 'bg-emerald-400'
        : paymentState === 'cancelled'
          ? 'bg-amber-400'
          : paymentState === 'error'
            ? 'bg-[#dc2626]'
            : 'bg-[#9c9c9c]';
    const spinner = paymentState === 'creating' || paymentState === 'capturing';
    return (
      <div role="status" className="flex items-center gap-3 border border-[#e2e8f0] px-4 py-3 text-[12px] text-[#5f5f5f]">
        <span className={`h-1.5 w-1.5 shrink-0 ${tone}`} />
        {spinner && <span className="h-3 w-3 shrink-0 animate-spin rounded-full border border-[#c8c8c8] border-t-white" />}
        <span className="break-keep">{paymentMessage}</span>
      </div>
    );
  })();

  const renderCell = (value: string, strong = false) => {
    if (value === '✓') return <span className={strong ? 'text-[#1a1a1a]' : 'text-[#5f5f5f]'}>+</span>;
    if (value === '✗') return <span className="text-[#a6a6a6]">−</span>;
    return <span className={strong ? 'text-[#1a1a1a]' : 'text-[#6b6b6b]'}>{value}</span>;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1a1a1a]">
      {showNavbar && <Navbar />}
      <main className="mx-auto max-w-[1400px] space-y-20 px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        {/* Hero */}
        <section>
          <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">
            <span>(01) Pricing</span>
            <span className="hidden sm:inline">Plans / USD · KRW</span>
          </div>

          <div className="mt-12 grid gap-10 md:grid-cols-12">
            <h1 className="break-keep text-[clamp(2.75rem,6vw,5rem)] font-semibold leading-[1.02] tracking-[-0.04em] md:col-span-7">
              필요한 만큼만,
              <br />
              <span className="text-[#888888]">명확하게.</span>
            </h1>
            <div className="md:col-span-4 md:col-start-9 md:self-end">
              <p className="break-keep text-[15px] leading-relaxed text-[#6b6b6b]">
                서비스 기능과 이용량에 따라 차등화된 플랜으로 필요한 만큼 선택하세요. 무료 체험부터 실무 운영, 조직 확장까지 단계별로 이용할 수 있습니다.
              </p>
              {isAuthenticated && (
                <p className="mt-6 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">
                  Current plan / <span className="text-[#1a1a1a]">{PRICING[userPlan].name}</span>
                </p>
              )}
            </div>
          </div>

          {statusBanner && <div className="mt-10">{statusBanner}</div>}
        </section>

        {/* Tiers */}
        <section aria-label="요금제 목록" className="grid gap-px border border-[#e2e8f0] bg-[#ececec] md:grid-cols-3">
          {tiers.map((plan) => {
            const isCurrentPlan = isAuthenticated && userPlan === plan.key;
            const paper = plan.key === 'PRO';
            const cta = getCta(plan.key);
            const showRate = plan.period === 'month';
            const isUpgradeTarget = isAuthenticated && plan.key !== 'FREE' && plan.key !== userPlan;
            const combinedFeatures = [
              ...plan.features.map((text) => ({ ok: true, text })),
              ...plan.limitations.map((text) => ({ ok: false, text })),
            ];
            const planIndex = plan.key === 'FREE' ? '01' : plan.key === 'PRO' ? '02' : '03';
            const ctaTone = paper
              ? '!border-black !bg-black !text-[#ecece8] hover:!bg-transparent hover:!text-black'
              : '';

            return (
              <div
                key={plan.key}
                className={`flex flex-col p-7 md:p-8 ${paper ? 'bg-[#ecece8] text-[#0a0a0b]' : 'bg-[#f8fafc] text-[#1a1a1a]'}`}
              >
                <div className={`flex items-center justify-between gap-3 border-b pb-4 ${paper ? 'border-black/15' : 'border-[#e2e8f0]'}`}>
                  <span className="font-mono text-[12px] uppercase tracking-[0.14em] opacity-45">
                    {planIndex} / {plan.name}
                  </span>
                  <span className="flex shrink-0 gap-1.5">
                    {paper && (
                      <span className="border border-black/25 px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-black/55">
                        추천
                      </span>
                    )}
                    {isCurrentPlan && (
                      <span className={`border px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${paper ? 'border-black/25 text-black/55' : 'border-[#d1d5db] text-[#666666]'}`}>
                        현재 플랜
                      </span>
                    )}
                  </span>
                </div>

                <div className="mt-8">
                  <p className={`min-h-[32px] break-keep text-[12px] leading-relaxed ${paper ? 'text-black/45' : 'text-[#888888]'}`}>
                    {plan.description}
                  </p>
                  <p className="mt-4 text-[clamp(2.25rem,4vw,3rem)] font-medium leading-none tracking-[-0.045em]">
                    {formatPlanPrice(plan.key)}
                  </p>
                  {showRate ? (
                    <p className="mt-3 font-mono text-[12px] leading-relaxed tracking-[0.02em] opacity-40">
                      환율 적용 약 {rateLoading ? '₩…' : `${formatWon(plan.priceUsd)}/월`}
                      <span className="mt-1 block">
                        기준일 {rateDate || '조회 중'} · {rateSource || 'USD/KRW'} · {rateLoading ? '조회 중' : `USD/KRW ${rate.toLocaleString()}`}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-3 font-mono text-[12px] leading-relaxed tracking-[0.02em] opacity-40">
                      {plan.key === 'FREE' ? '가입 후 바로 이용' : '도입 범위에 따라 맞춤 견적'}
                      <span className="mt-1 block">
                        {plan.key === 'ENTERPRISE' ? '문의 접수 후 요구사항에 맞춰 안내' : '핵심 기능을 제한된 범위로 제공'}
                      </span>
                    </p>
                  )}
                </div>

                <ul className={`mt-8 flex-1 border-t ${paper ? 'border-black/15' : 'border-[#e2e8f0]'}`}>
                  {combinedFeatures.map((f, j) => (
                    <li
                      key={j}
                      className={`flex items-start gap-3 border-b py-2.5 text-[12px] ${
                        paper ? 'border-black/10' : 'border-[#f0f0f0]'
                      } ${f.ok ? (paper ? 'text-black/70' : 'text-[#505050]') : paper ? 'text-black/25' : 'text-[#9c9c9c]'}`}
                    >
                      <span aria-hidden className="mt-[1px] w-3 shrink-0 font-mono text-[12px]">
                        {f.ok ? '+' : '−'}
                      </span>
                      <span className="break-keep">{f.text}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  {isCurrentPlan ? (
                    <Button variant="outline" className={`w-full ${paper ? '!border-black/20 !text-black/35' : ''}`} disabled>
                      현재 사용 중
                    </Button>
                  ) : isUpgradeTarget ? (
                    <Button
                      variant={cta.variant}
                      className={`w-full ${ctaTone}`}
                      onClick={() => handleUpgrade(plan.key)}
                      disabled={paymentState === 'creating' || paymentState === 'capturing'}
                    >
                      {paymentState === 'creating' ? '처리 중…' : cta.label}
                    </Button>
                  ) : cta.external ? (
                    <a href={cta.href} target="_blank" rel="noopener noreferrer">
                      <Button variant={cta.variant} className={`w-full ${ctaTone}`}>{cta.label}</Button>
                    </a>
                  ) : (
                    <Link href={cta.href}>
                      <Button variant={cta.variant} className={`w-full ${ctaTone}`}>{cta.label}</Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Receipt submission for pending payments */}
        {isAuthenticated && paypalEnabled && (
          <section className="space-y-4 border border-[#e2e8f0] p-6 md:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-[13px] text-[#4a4a4a]">결제 완료 후 활성화</h3>
              <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">Manual verify</span>
            </div>
            <p className="max-w-2xl break-keep text-[12px] leading-relaxed text-[#7d7d7d]">
              PayPal 결제를 완료했다면 결제 후 자동으로 활성화됩니다 (보통 1분 이내). 자동 활성화가 되지 않으면 PayPal 거래ID를 입력해 즉시 검증·활성화할 수 있습니다.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="receipt-id" className="mb-1 block font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">
                  Transaction ID
                </label>
                <input
                  id="receipt-id"
                  type="text"
                  value={receiptId}
                  onChange={(e) => setReceiptId(e.target.value)}
                  placeholder="PayPal 거래ID"
                  className="w-full border-b border-[#d9dde3] bg-transparent py-2 text-[13px] text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
                />
              </div>
              <Button
                variant="outline"
                onClick={handleConfirmReceipt}
                isLoading={confirming}
                disabled={!receiptId.trim()}
              >
                거래ID로 활성화
              </Button>
            </div>
          </section>
        )}

        <div className="flex items-start gap-3 border-l border-[#d9dde3] pl-4">
          <span className="mt-0.5 shrink-0 font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">Note</span>
          <p className="break-keep text-[12px] leading-relaxed text-[#888888]">
            결제 수단/링크는 운영 환경 설정에 따라 제공됩니다. 결제 링크가 노출되지 않는 경우 문의를 통해 업그레이드 절차를 안내받을 수 있습니다.
          </p>
        </div>

        {/* Comparison table */}
        <section className="border border-[#e2e8f0]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] px-5 py-4">
            <h2 className="text-[13px] text-[#505050]">상세 기능 / 이용 한도 비교</h2>
            {isAuthenticated && (
              <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-[#929292]">
                + 표시는 현재 플랜에서 사용 가능
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-[12px]">
              <thead>
                <tr className="border-b border-[#e2e8f0] bg-[#fafafa] font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">
                  <th className="px-5 py-3 text-left font-normal">Item</th>
                  <th className="px-5 py-3 text-center font-normal">Free</th>
                  <th className="px-5 py-3 text-center font-normal text-[#555555]">Pro</th>
                  <th className="px-5 py-3 text-center font-normal text-[#555555]">Enterprise</th>
                  {isAuthenticated && <th className="px-5 py-3 text-center font-normal">내 플랜</th>}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row, i) => {
                  const available = isFeatureAvailable(row.plan);
                  return (
                    <tr key={i} className="border-b border-[#f0f0f0] transition-colors last:border-0 hover:bg-[#fafafa]">
                      <td className="px-5 py-3 text-[#555555]">{row.feature}</td>
                      <td className="px-5 py-3 text-center">{renderCell(row.free)}</td>
                      <td className="px-5 py-3 text-center">{renderCell(row.pro, true)}</td>
                      <td className="px-5 py-3 text-center">{renderCell(row.ent, true)}</td>
                      {isAuthenticated && (
                        <td className="px-5 py-3 text-center">
                          {available ? <span className="text-[#1a1a1a]">+</span> : <span className="text-[#a6a6a6]">−</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Flow */}
        <section>
          <div className="flex items-baseline justify-between border-b border-[#e2e8f0] pb-4">
            <h3 className="text-[13px] text-[#555555]">CERT SecurityAI Lab 이용 흐름</h3>
            <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">01 → 05</span>
          </div>
          <ol className="mt-0 grid gap-px border-x border-b border-[#e2e8f0] bg-[#ececec] sm:grid-cols-5">
            {['자산 선택', '스크립트 다운로드', '실행 후 결과 업로드', 'AI 분석', '보고서/분석'].map((step, i) => (
              <li key={i} className="bg-[#f8fafc] p-4">
                <span className="font-mono text-[12px] text-[#929292]">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-3 break-keep text-[12px] text-[#555555]">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 max-w-2xl break-keep text-[12px] leading-relaxed text-[#888888]">
            대상 시스템 진단 결과를 업로드하면 AI가 취약점과 조치 방안을 분석합니다. 플랜에 따라 자산/진단 한도와 보고서·갭 분석·운영명세서 등 고급 기능 이용 범위가 달라집니다.
          </p>
        </section>

        {/* Enterprise */}
        <section className="grid gap-8 border border-[#e2e8f0] p-8 md:grid-cols-12 md:items-end md:p-10">
          <div className="md:col-span-7">
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#929292]">(02) Enterprise</p>
            <h3 className="mt-4 text-[clamp(1.75rem,3.5vw,2.75rem)] font-medium leading-none tracking-[-0.035em]">
              Custom scope.
            </h3>
            <p className="mt-4 max-w-lg break-keep text-[13px] leading-relaxed text-[#737373]">
              조직 규모, 자산 수, 운영 방식에 맞춘 Enterprise 구성을 문의해주세요.
            </p>
          </div>
          <div className="md:col-span-4 md:col-start-9">
            <Link href="/contact">
              <Button variant="outline" className="w-full">영업팀에 문의하기</Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}


export default function PricingComparison() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#f8fafc]"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>}>
      <PricingComparisonInner />
    </Suspense>
  );
}

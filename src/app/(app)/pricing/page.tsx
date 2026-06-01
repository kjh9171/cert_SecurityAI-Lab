// ============================================================
// pricing/page.tsx — SecuAudit 2.0 요금제 선택 페이지
// Free/Pro/Enterprise 플랜 카드와 구독 현황을 표시한다.
// 사용자 플랜에 따라 버튼 문구와 접근 권한이 동적으로 변경된다.
// ============================================================
'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/(app)/ui/Button';

// ============================================================
// 달러-원 환율 (고정값)
// ============================================================
const EXCHANGE_RATE = 1380;

// ============================================================
// Subscription 인터페이스: 구독 정보 타입 정의
// ============================================================
interface Subscription {
  id: string;
  plan: 'PRO' | 'ENTERPRISE';
  paymentId?: string;
  paymentStatus: 'pending' | 'completed' | 'rejected';
  amount?: number;
  createdAt: string;
  startedAt?: string | null;
  approvedAt?: string | null;
  expiresAt?: string | null;
}

// ============================================================
// PayPal 결제 링크 매핑 (플랜별 고정 링크)
// ============================================================
const PAYPAL_LINKS: Record<string, string> = {
  PRO: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
  ENTERPRISE: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
};

// ============================================================
// 플랜별 요금 및 기능 정의
// 각 플랜의 가격, 기간, 제공 기능 목록을 포함한다.
// ============================================================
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

// ============================================================
// PlanCTA 인터페이스: 버튼 표시 정보
// ============================================================
interface PlanCTA {
  label: string;
  href?: string;
  disabled: boolean;
  variant: 'primary' | 'secondary' | 'outline';
}

// ============================================================
// Pricing 메인 컴포넌트
// ============================================================
export default function Pricing() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // 현재 사용자의 플랜 상태
  const [currentPlan, setCurrentPlan] = useState<string>('FREE');
  // 구독 내역 목록
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  // 로딩 상태
  const [loading, setLoading] = useState(true);
  // 에러 메시지
  const [error, setError] = useState<string | null>(null);
  // 성공 메시지 (alert 대신 인라인 표시)
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // ============================================================
  // 초기 로드: 세션 정보와 구독 내역을 불러온다
  // ============================================================
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login');
      return;
    }
    setCurrentPlan(session?.user?.plan || 'FREE');
    fetchSubscriptions();
  }, [session, status]);

  // ============================================================
  // 구독 내역 API 호출
  // ============================================================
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

  // ============================================================
  // 플랜명 → DB plan 값 매핑
  // ============================================================
  const planNameMap: Record<string, 'PRO' | 'ENTERPRISE'> = {
    Pro: 'PRO',
    Enterprise: 'ENTERPRISE',
  };

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingPlan, setPendingPlan] = useState<{ name: string; planKey: 'PRO' | 'ENTERPRISE' } | null>(null);
  const [showPaymentConfirmForm, setShowPaymentConfirmForm] = useState<string | null>(null);
  const [paymentIdInput, setPaymentIdInput] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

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

  // ============================================================
  // 플랜별 버튼 속성 계산
  // 현재 사용자의 플랜과 대상 플랜을 비교하여
  // 버튼 라벨, 비활성화 여부, 스타일을 결정한다.
  // ============================================================
  const getPlanCTA = (planData: typeof plans[0]): PlanCTA => {
    /* ============================================================ */
    /* 현재 사용자의 플랜과 동일한 플랜이면 '현재 플랜' 버튼 표시 */
    /* 비활성화 상태로 설정하여 추가 업그레이드가 불가능함을 나타냄 */
    /* ============================================================ */
    if (currentPlan === planData.name) {
      return { label: '현재 플랜', href: undefined, disabled: true, variant: 'outline' };
    }
    if (currentPlan === planData.name) {
      return { label: '현재 플랜', href: undefined, disabled: true, variant: 'outline' };
    }

    const isPro = planData.name === 'Pro';
    const isEnter = planData.name === 'Enterprise';

    if (currentPlan === 'FREE') {
      return {
        label: isPro ? '프로 (Pro)업그레이드' : isEnter ? '엔터프라이즈 구매' : planData.name,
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

  // ============================================================
  // 구독 상태 뱃지 생성
  // 대비를 높여 어두운 배경에서도 잘 보이도록 스타일링
  // completed: 완료됨, pending: 승인 대기 중, rejected: 거절됨
  // ============================================================
  const getStatusBadge = (status?: string) => {
    if (!status || status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          완료됨
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
          승인 대기 중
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
    return null;
  };

  // ============================================================
  // 업그레이드 버튼 렌더링
  // 현재 플랜에 따라 다음 중 하나를 반환:
  // - 비활성화 버튼 ('현재 사용 중')
  // - PayPal 링크 (Pro/Enterprise 구매)
  // - 문의하기 버튼
  // 클릭 핸들러로 handleUpgradeRequest 호출 (alert 제거, successMessage 대신 인라인 표시) 
  // ============================================================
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
        onClick={() => handleUpgradeClick(plan.name)}
        variant={cta.variant === 'primary' ? 'primary' : cta.variant}
        className="w-full"
        isLoading={loading}
      >
        {cta.label}
      </Button>
    );
  };

  // ============================================================
  // JSX 렌더링
  // ============================================================
  return (
    <div className="max-w-5xl mx-auto py-10 space-y-10">
      {/* 헤더: 페이지 제목 및 설명 */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-brand-primary mb-3">요금제 선택</h1>
        <p className="text-text-secondary text-lg">
          우리 회사 규모에 맞는 플랜으로 완벽한 보안 감사를 시작하세요.
        </p>
      </div>

      {/* ============================================================ */}
      {/* 에러 메시지 영역 — 요청 실패 시 표시 */}
      {/* ============================================================ */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* ============================================================ */}
      {/* 성공 메시지 영역 (alert 대체) — PayPal 결제 완료 후 표시 */}
      {/* alert() 대신 인라인으로 부드러운 UX 제공 */}
      {/* ============================================================ */}
      {successMessage && (
        <div className="bg-emerald-500/20 border border-emerald-500/30 rounded-xl p-4 text-emerald-300 text-sm">
          {successMessage}
        </div>
      )}

      {subscriptions.length > 0 && (
        <div className="bg-slate-800/80 border border-cyan-500/30 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-white mb-3">구독 현황</h3>
          {subscriptions.map((sub) => (
            <div key={sub.id} className="py-3 border-b border-slate-700 last:border-0">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-white text-base">
                  {sub.plan === 'PRO' ? 'Pro' : sub.plan === 'ENTERPRISE' ? 'Enterprise' : ''}
                </span>
                {getStatusBadge(sub.paymentStatus)}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
                <span>신청일: {new Date(sub.createdAt).toLocaleDateString('ko-KR')}</span>
                {sub.approvedAt && (
                  <span>승인일: {new Date(sub.approvedAt).toLocaleDateString('ko-KR')}</span>
                )}
                {sub.startedAt && (
                  <span>구독 시작: {new Date(sub.startedAt).toLocaleDateString('ko-KR')}</span>
                )}
                {sub.expiresAt && (
                  <span>만료일: {new Date(sub.expiresAt).toLocaleDateString('ko-KR')}</span>
                )}
                {sub.amount && (
                  <span>금액: ${sub.amount}/월</span>
                )}
              </div>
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
            </div>
          ))}
        </div>
      )}

      {/* ============================================================ */}
      {/* 플랜 카드 그리드 (3열 레이아웃) */}
      {/* ============================================================ */}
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
            {/* 인기 플랜 뱃지 */}
            {plan.highlight && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-brand-accent text-white text-xs font-bold px-4 py-1.5 rounded-full whitespace-nowrap">
                가장 인기
              </div>
            )}

            {/* 플랜명 */}
            <h3 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h3>
            {/* 가격 표시 */}
            <div className="mb-1">
              <span className="text-4xl font-extrabold text-brand-primary">{plan.price}</span>
              <span className="text-gray-500 ml-1">{plan.period}</span>
            </div>
            {/* 한화 환산 가격 */}
            <div className="text-sm text-gray-500 mb-6">
              (환율 적용 약 {plan.wonPrice}/월)
            </div>

            {/* 기능 목록 */}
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

            {/* 업그레이드/구매 버튼 */}
            {renderUpgradeButton(plan)}
          </div>
        ))}
      </div>

      {/* ============================================================ */}
      {/* SecuAudit 이용 흐름 안내 */}
      {/* ============================================================ */}
      <div className="bg-white border border-gray-100 rounded-xl p-8">
               <h3 className="text-lg font-bold text-brand-primary mb-4 text-center">CERT SecuAudit 이용 흐름</h3>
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

       {/* ============================================================ */}
       {/* 맞춤형 견적 섹션 — 기업 맞춤 요금제 안내 */}
       {/* 대규모 조직 또는 특수 요구사항이 있는 경우 문의 유도 */}
       {/* ============================================================ */}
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
           <div className="bg-slate-800 border border-slate-600 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
             <h3 className="text-sm font-bold text-white mb-4">결제 확인</h3>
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
               <div className="flex flex-col sm:flex-row gap-3">
                 <Button
                   variant="outline"
                   className="w-full sm:w-auto"
                   onClick={handleClosePaymentModal}
                 >
                   취소
                 </Button>
                 <Button
                   variant="primary"
                   className="w-full sm:w-auto"
                   onClick={handlePayNow}
                 >
                   PayPal로 결제하기
                 </Button>
               </div>
             </div>
           </div>
         </div>
       )}
     </div>
   );
 }

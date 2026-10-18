'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';

interface ExchangeRateInfo {
  rate: number;
  date: string;
  source: string;
}

export default function PricingComparison() {
  const { data: session } = useSession();
  const [userPlan, setUserPlan] = useState('FREE');
  const [exchangeRate, setExchangeRate] = useState<ExchangeRateInfo | null>(null);
  const [rateLoading, setRateLoading] = useState(true);
  const isAuthenticated = !!session?.user;

  useEffect(() => {
    if (session?.user?.plan) {
      setUserPlan(session.user.plan);
    }
  }, [session]);

  useEffect(() => {
    fetch('/api/exchange-rate')
      .then((r) => r.json())
      .then((data: ExchangeRateInfo) => {
        setExchangeRate(data);
        setRateLoading(false);
      })
      .catch(() => {
        setExchangeRate({ rate: 1380, date: new Date().toISOString().slice(0, 10), source: '기준 환율 (API 조회 실패)' });
        setRateLoading(false);
      });
  }, []);

  const rate = exchangeRate?.rate ?? 1380;
  const rateDate = exchangeRate?.date ?? '';
  const rateSource = exchangeRate?.source ?? '';

  const formatWon = (usd: number) => `₩${Math.round(usd * rate).toLocaleString()}`;

  const plans = [
    {
      name: 'Free',
      key: 'FREE',
      price: '$0',
      usdPrice: 0,
      period: '영구 무료',
      highlight: false,
      features: [
        { ok: true, text: '자산 등록 무제한' },
        { ok: true, text: '스크립트 진단 무제한' },
        { ok: true, text: 'AI 분석 무제한' },
        { ok: true, text: '기본 대시보드' },
        { ok: true, text: '조치 가이드 (제한)' },
        { ok: false, text: '팀 협업' },
        { ok: false, text: 'ISMS-P Gap 분석' },
        { ok: false, text: '운영명세서 관리' },
        { ok: false, text: '보고서 서비스 (PDF)' },
      ],
      cta: { label: '무료로 시작하기', href: '/auth/register', variant: 'outline' as const },
      showRate: true,
    },
    {
      name: 'Pro',
      key: 'PRO',
      price: '$499',
      usdPrice: 499,
      period: '/ 월',
      highlight: true,
      features: [
        { ok: true, text: '자산 등록 무제한' },
        { ok: true, text: '스크립트 진단 무제한' },
        { ok: true, text: 'AI 분석 무제한' },
        { ok: true, text: '기본 대시보드' },
        { ok: true, text: '조치 가이드 전체' },
        { ok: true, text: '팀 협업 (최대 3인)' },
        { ok: true, text: '정기 진단 예약' },
        { ok: true, text: '보고서 서비스 (PDF)' },
        { ok: true, text: 'ISMS-P Gap 분석' },
        { ok: true, text: '운영명세서 관리' },
        { ok: true, text: '24/7 기술지원' },
      ],
      cta: {
        label: 'Pro 구매',
        href: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
        variant: 'primary' as const,
      },
      showRate: true,
    },
    {
      name: 'Enterprise',
      key: 'ENTERPRISE',
      price: '맞춤',
      usdPrice: 0,
      period: '',
      highlight: false,
      features: [
        { ok: true, text: 'Pro 플랜 전체 기능' },
        { ok: true, text: '화이트라벨 리포트' },
        { ok: true, text: '사용자 무제한' },
        { ok: true, text: '전담 매니저 배정' },
        { ok: true, text: '전문가 컨설팅' },
        { ok: true, text: '365일/24시간 기술지원' },
        { ok: true, text: '맞춤형 계약' },
      ],
      cta: {
        label: '영업팀 문의',
        href: '/contact',
        variant: 'outline' as const,
      },
      showRate: false,
    },
  ];

  const comparisonRows = [
    { feature: '자산 등록', free: '무제한', pro: '무제한', ent: '무제한', plan: 'FREE' },
    { feature: '스크립트 진단', free: '무제한', pro: '무제한', ent: '무제한', plan: 'FREE' },
    { feature: 'AI 분석', free: '무제한', pro: '무제한', ent: '무제한', plan: 'FREE' },
    { feature: '기본 대시보드', free: '✓', pro: '✓', ent: '✓', plan: 'FREE' },
    { feature: '조치 가이드', free: '제한', pro: '전체', ent: '전체', plan: 'PRO' },
    { feature: '팀 협업', free: '✗', pro: '3인', ent: '무제한', plan: 'PRO' },
    { feature: '정기 진단 예약', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' },
    { feature: '보고서 서비스 (PDF)', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' },
    { feature: 'ISMS-P Gap 분석', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' },
    { feature: '운영명세서 관리', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' },
    { feature: '24/7 기술지원', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' },
    { feature: '화이트라벨 리포트', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '전담 매니저', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '전문가 컨설팅', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
  ];

  const isFeatureAvailable = (requiredPlan: string) => {
    if (!isAuthenticated) return false;
    const planOrder = ['FREE', 'PRO', 'ENTERPRISE'];
    const userIndex = planOrder.indexOf(userPlan);
    const requiredIndex = planOrder.indexOf(requiredPlan);
    return userIndex >= requiredIndex;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0A0E1A] via-[#0D1321] to-[#080B11]">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        <div className="text-center space-y-3">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight bg-gradient-to-b from-white via-cyan-100 to-slate-300 bg-clip-text text-transparent">요금제 비교</h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            회사 규모와 요구사항에 맞는 최적의 플랜을 선택하세요.
            <span className="block text-cyan-300/80 text-base mt-1">이메일 1건, PDF 보고서 1건, Gap 분석 1건 — 그 차이가 보안 컴플라이언스입니다.</span>
          </p>
          {isAuthenticated && (
            <div className="mt-4 inline-flex items-center px-4 py-2 rounded-full bg-cyan-500/10 text-cyan-400 font-semibold text-sm border border-cyan-500/20">
              현재 플랜: <span className="ml-1 font-bold">{userPlan === 'FREE' ? 'Free' : userPlan === 'PRO' ? 'Pro' : 'Enterprise'}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan, i) => {
            const isCurrentPlan = isAuthenticated && userPlan === plan.key;
            return (
              <div
                key={i}
                className={`relative flex flex-col bg-gradient-to-b from-[#111827] to-[#0D1321] rounded-2xl border-2 p-8 transition-transform duration-300 hover:-translate-y-1 hover:shadow-2xl ${
                  plan.highlight
                    ? 'border-cyan-400/60 shadow-xl shadow-cyan-500/10 scale-[1.03] z-10'
                    : 'border-[rgba(255,255,255,0.08)] hover:border-cyan-500/30'
                } ${isCurrentPlan ? 'ring-2 ring-cyan-400/40 shadow-lg shadow-cyan-500/10' : ''}`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-xs font-extrabold px-4 py-1.5 rounded-full whitespace-nowrap shadow-lg shadow-cyan-500/30 border border-cyan-300/20">
                    ⭐ 가장 인기 — Pro 플랜
                  </div>
                )}
                {isCurrentPlan && (
                  <div className="absolute -top-3 right-4 bg-gradient-to-r from-emerald-500 to-teal-400 text-white text-xs font-extrabold px-3 py-1 rounded-full shadow-md shadow-emerald-500/20 border border-emerald-300/20">
                    현재 플랜
                  </div>
                )}
                <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                <div className="mb-1">
                  <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                  {plan.period && <span className="text-slate-400 ml-1">{plan.period}</span>}
                </div>
                {plan.showRate ? (
                  <div className="text-sm text-slate-500 mb-4">
                    (환율 적용 약 {rateLoading ? '₩...' : `${formatWon(plan.usdPrice)}/월`})
                    <span className="block text-[10px] text-slate-600 mt-0.5">
                      * 기준일: {rateDate || '조회 중'} | {rateSource || 'USD/KRW'} | {rateLoading ? '조회 중' : `USD/KRW ${rate.toLocaleString()}`}
                      {rateLoading && <span className="ml-1 animate-pulse">·</span>}
                    </span>
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 mb-4">
                    기업 맞춤형 플랜 — 별도 문의
                    <span className="block text-[10px] text-slate-600 mt-0.5">
                      견적은 문의 접수 후 영업일 기준 2일 이내 안내
                    </span>
                  </div>
                )}
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((f, j) => (
                    <li
                      key={j}
                      className={`flex items-start text-sm ${f.ok ? 'text-slate-200' : 'text-slate-600'}`}
                    >
                      <span className={`mr-2 font-bold ${f.ok ? 'text-cyan-400' : 'text-slate-600'}`}>
                        {f.ok ? '✓' : '✗'}
                      </span>
                      {f.text}
                    </li>
                  ))}
                </ul>
                {isCurrentPlan ? (
                  <Button variant="outline" className="w-full" disabled>
                    현재 사용 중
                  </Button>
                ) : plan.cta.href?.startsWith('http') ? (
                  <a href={plan.cta.href} target="_blank" rel="noopener noreferrer">
                    <Button variant={plan.cta.variant} className="w-full">
                      {plan.cta.label}
                    </Button>
                  </a>
                ) : (
                  <Link href={plan.cta.href || '/'}>
                    <Button variant={plan.cta.variant} className="w-full">
                      {plan.cta.label}
                    </Button>
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Payment Notice */}
        <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-4 text-center">
          <p className="text-xs text-amber-400/80">
            💳 국내 카드 결제 및 계좌이체는 준비 중입니다. 현재는 PayPal을 통해 결제하실 수 있습니다.
          </p>
        </div>

        <div className="bg-[#0F1629] rounded-xl border border-[rgba(0,212,255,0.12)] overflow-hidden">
          <div className="px-6 py-4 bg-[#0A0E1A] border-b border-[rgba(0,212,255,0.08)] flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">상세 기능 비교</h2>
            {isAuthenticated && (
              <span className="text-xs text-slate-500">
                ✓ 표시는 현재 플랜에서 사용 가능한 기능입니다
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(0,212,255,0.08)] bg-[#0A0E1A]">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase">기능</th>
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
                          {available ? (
                            <span className="text-emerald-400 font-bold">✓</span>
                          ) : (
                            <span className="text-slate-600">✗</span>
                          )}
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
            {['자산선택', '스크립트 다운로드', '실행 후 결과 업로드', 'AI 분석', '보고서'].map((step, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium">
                  {step}
                </div>
                {i < 4 && <span className="text-cyan-400 text-xl">→</span>}
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-slate-400 mt-6 max-w-2xl mx-auto leading-relaxed">
            담당자가 보안 진단 스크립트를 다운로드하여 대상 시스템에서 실행한 후, 
            결과 텍스트를 업로드하면 AI가 분석하여 취약점과 조치 방안을 제공합니다. 
            운영명세서와 Gap 분석은 이용자가 서비스에서 직접 현황을 입력하면 
            저장 및 통계 분석하여 맞춤형 보고서로 제공합니다.
          </p>
        </div>

        <div className="text-center bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-8">
          <h3 className="text-lg font-bold text-white mb-2">맞춤형 견적이 필요하신가요?</h3>
          <p className="text-slate-400 mb-4">
            대규모 조직 또는 특수 요구사항이 있으시면 문의해주세요.
          </p>
          <Link href="/contact">
            <Button variant="outline">
              영업팀에 문의하기
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

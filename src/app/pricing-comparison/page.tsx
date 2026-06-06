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
      hasAnnual: false,
      features: [
        { ok: true, text: '자산 등록 1개' },
        { ok: true, text: '스크립트 진단 1회' },
        { ok: true, text: 'AI 분석 1회' },
        { ok: true, text: '기본 대시보드' },
        { ok: false, text: '팀 협업' },
        { ok: false, text: 'ISMS-P Gap 분석' },
        { ok: false, text: '운영명세서 관리' },
        { ok: false, text: '보고서 서비스 (PDF)' },
      ],
      cta: { label: '무료로 시작하기', href: '/auth/register', variant: 'outline' as const },
    },
    {
      name: 'Pro',
      key: 'PRO',
      price: '$69',
      usdPrice: 69,
      period: '/ 월',
      highlight: true,
      hasAnnual: true,
      features: [
        { ok: true, text: '자산 등록 무제한' },
        { ok: true, text: '스크립트 진단 무제한' },
        { ok: true, text: 'AI 분석 무제한' },
        { ok: true, text: '기본 대시보드' },
        { ok: true, text: '조치 가이드 전체' },
        { ok: true, text: '팀 협업 (최대 3인)' },
        { ok: true, text: '정기 진단 예약' },
        { ok: false, text: '보고서 서비스 (PDF)' },
        { ok: false, text: 'ISMS-P Gap 분석' },
        { ok: false, text: '운영명세서 관리' },
        { ok: false, text: '전문가 컨설팅' },
      ],
      cta: {
        label: '프로(Pro)업그레이드',
        href: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
        variant: 'primary' as const,
      },
    },
    {
      name: 'Enterprise',
      key: 'ENTERPRISE',
      price: '$499',
      usdPrice: 499,
      period: '/ 월',
      highlight: false,
      hasAnnual: true,
      features: [
        { ok: true, text: 'Pro 플랜 전체 기능' },
        { ok: true, text: '보고서 서비스 (PDF)' },
        { ok: true, text: 'ISMS-P Gap 분석' },
        { ok: true, text: '운영명세서 관리' },
        { ok: true, text: '정보보안전문가 컨설팅' },
        { ok: true, text: '365일/24시간 기술지원' },
        { ok: true, text: '화이트라벨 리포트' },
        { ok: true, text: '사용자 무제한' },
        { ok: true, text: '전담 매니저 배정' },
      ],
      cta: {
        label: '엔터프라이즈 구매',
        href: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
        variant: 'outline' as const,
      },
    },
  ];

  const comparisonRows = [
    { feature: '자산 등록', free: '1개', pro: '무제한', ent: '무제한', plan: 'FREE' },
    { feature: '스크립트 진단', free: '1회', pro: '무제한', ent: '무제한', plan: 'FREE' },
    { feature: 'AI 분석', free: '1회', pro: '무제한', ent: '무제한', plan: 'FREE' },
    { feature: '기본 대시보드', free: '✓', pro: '✓', ent: '✓', plan: 'FREE' },
    { feature: '조치 가이드', free: '제한', pro: '전체', ent: '전체', plan: 'PRO' },
    { feature: '팀 협업', free: '✗', pro: '3인', ent: '무제한', plan: 'PRO' },
    { feature: '정기 진단 예약', free: '✗', pro: '✓', ent: '✓', plan: 'PRO' },
    { feature: '보고서 서비스 (PDF)', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: 'ISMS-P Gap 분석', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '운영명세서 관리', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '전문가 컨설팅', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '24/7 기술지원', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '화이트라벨 리포트', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
    { feature: '전담 매니저', free: '✗', pro: '✗', ent: '✓', plan: 'ENTERPRISE' },
  ];

  const isFeatureAvailable = (requiredPlan: string) => {
    if (!isAuthenticated) return false;
    const planOrder = ['FREE', 'PRO', 'ENTERPRISE'];
    const userIndex = planOrder.indexOf(userPlan);
    const requiredIndex = planOrder.indexOf(requiredPlan);
    return userIndex >= requiredIndex;
  };

  return (
    <div className="min-h-screen bg-neutral-bg">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-brand-primary mb-3">요금제 비교</h1>
          <p className="text-text-secondary text-lg">
            회사 규모와 요구사항에 맞는 최적의 플랜을 선택하세요.
          </p>
          {isAuthenticated && (
            <div className="mt-4 inline-flex items-center px-4 py-2 rounded-full bg-brand-accent/10 text-brand-accent font-semibold text-sm border border-brand-accent/20">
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
                className={`relative flex flex-col bg-white rounded-xl border-2 shadow-sm p-8 ${
                  plan.highlight
                    ? 'border-brand-accent scale-105 shadow-xl'
                    : 'border-gray-200'
                } ${isCurrentPlan ? 'ring-4 ring-brand-accent/30' : ''}`}
              >
                {plan.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-brand-accent text-white text-xs font-bold px-4 py-1.5 rounded-full whitespace-nowrap">
                    가장 인기
                  </div>
                )}
                {isCurrentPlan && (
                  <div className="absolute -top-4 right-4 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    현재 플랜
                  </div>
                )}
                <h3 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h3>
                <div className="mb-1">
                  <span className="text-4xl font-extrabold text-brand-primary">{plan.price}</span>
                  <span className="text-gray-500 ml-1">{plan.period}</span>
                </div>
                  <div className="text-sm text-gray-500 mb-4">
                    (환율 적용 약 {rateLoading ? '₩...' : `${formatWon(plan.usdPrice)}/월`})
                    <span className="block text-[10px] text-gray-400 mt-0.5">
                      * 기준일: {rateDate || '조회 중'} | {rateSource || 'USD/KRW'} | {rateLoading ? '조회 중' : `USD/KRW ${rate.toLocaleString()}`}
                      {rateLoading && <span className="ml-1 animate-pulse">·</span>}
                    </span>
                  </div>
                  {plan.hasAnnual && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-6">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-green-700 font-medium">연간 결제 시</span>
                        <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-bold">20% 할인</span>
                      </div>
<p className="text-sm font-bold text-green-800 mt-1">{formatWon(plan.usdPrice * 12 * 0.8)}/년</p>
                       <p className="text-[10px] text-green-600">월 기준 {formatWon(plan.usdPrice)} × 12개월의 80% (USD ${Math.round(plan.usdPrice * 12 * 0.8)})</p>
                      <Link href="/contact" className="text-[10px] text-cyan-600 underline mt-1 inline-block hover:text-cyan-700 transition-colors">연간 결제는 문의하기 →</Link>
                    </div>
                  )}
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

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b flex justify-between items-center">
            <h2 className="text-lg font-bold text-brand-primary">상세 기능 비교</h2>
            {isAuthenticated && (
              <span className="text-xs text-gray-500">
                ✓ 표시는 현재 플랜에서 사용 가능한 기능입니다
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">기능</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Free</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-brand-accent uppercase">Pro</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-brand-primary uppercase">Enterprise</th>
                  {isAuthenticated && <th className="px-6 py-3 text-center text-xs font-semibold text-green-600 uppercase">내 플랜</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {comparisonRows.map((row, i) => {
                  const available = isFeatureAvailable(row.plan);
                  return (
                    <tr key={i} className={`hover:bg-gray-50/50 ${!available && isAuthenticated ? 'bg-gray-50/30' : ''}`}>
                      <td className="px-6 py-3 font-medium text-gray-800">{row.feature}</td>
                      <td className="px-6 py-3 text-center text-gray-600">{row.free}</td>
                      <td className="px-6 py-3 text-center font-semibold text-brand-accent">{row.pro}</td>
                      <td className="px-6 py-3 text-center font-semibold text-brand-primary">{row.ent}</td>
                      {isAuthenticated && (
                        <td className="px-6 py-3 text-center">
                          {available ? (
                            <span className="text-green-500 font-bold">✓</span>
                          ) : (
                            <span className="text-gray-300">✗</span>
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

        <div className="bg-white border border-gray-100 rounded-xl p-8">
                <h3 className="text-lg font-bold text-brand-primary mb-4 text-center">CERT SecurityAI Lab 이용 흐름</h3>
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
            결과 텍스트를 업로드하면 AI가 분석하여 취약점과 조치 방안을 제공합니다. 
            운영명세서와 Gap 분석은 이용자가 서비스에서 직접 현황을 입력하면 
            저장 및 통계 분석하여 맞춤형 보고서로 제공합니다.
          </p>
        </div>

        <div className="text-center bg-white border border-gray-100 rounded-xl p-8">
          <h3 className="text-lg font-bold text-brand-primary mb-2">맞춤형 견적이 필요하신가요?</h3>
          <p className="text-gray-600 mb-4">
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

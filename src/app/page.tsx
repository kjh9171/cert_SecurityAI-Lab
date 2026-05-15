'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { signIn } from 'next-auth/react';
import { Shield, Server, FileText, CheckCircle, ArrowRight, Lock, Brain, FileCheck, Loader2, CreditCard, MessageSquare, X, Mail, User } from 'lucide-react';

const plans = [
  {
    name: 'FREE',
    price: '무료',
    description: '서버 진단 월 1회, 샘플 보고서 열람',
    features: ['서버 진단 월 1회', '샘플 보고서 열람', '기본 대시보드'],
    cta: '시작하기',
    href: '/register',
    popular: false,
  },
  {
    name: 'STANDARD',
    price: '$69/월',
    description: '₩99,000/월 (결제 시점 환율 적용)',
    features: ['무제한 서버 진단', 'AI 분석 보고서', 'PDF 보고서 생성', '이메일 알림', 'ISMS-P 매핑'],
    cta: 'PayPal로 결제',
    href: '#',
    popular: true,
  },
  {
    name: 'PREMIUM',
    price: '$499/월',
    description: '₩690,000/월 (결제 시점 환율 적용)',
    features: ['STANDARD 전체 기능', 'ISMS-P 문서 자동화', '갭 분석 보고서', '운영명세서', '전담 컨설턴트'],
    cta: 'PayPal로 결제',
    href: '#',
    popular: false,
  },
];

const workflows = [
  {
    step: '01',
    title: '서버 진단 스크립트 실행',
    description: 'KISA 기술적 취약점 가이드 기반의 진단 스크립트를 다운로드하고 서버에서 실행합니다.',
    icon: Server,
  },
  {
    step: '02',
    title: '결과 파일 업로드',
    description: '진단 결과를 파일로 업로드하면 AI가 자동으로 분석하여 취약점을 분류합니다.',
    icon: FileText,
  },
  {
    step: '03',
    title: '보고서 확인 및 인증',
    description: 'AI 분석 보고서와 ISMS-P 매핑 결과를 확인하고 인증 문서를 작성합니다.',
    icon: Shield,
  },
];

function PricingCard({ plan, onSubscribe, processing }: {
  plan: typeof plans[0];
  onSubscribe: () => void;
  processing: boolean;
}) {
  return (
    <div
      className={`relative rounded-xl border ${
        plan.popular
          ? 'border-cyan-500 bg-slate-800/50'
          : 'border-slate-800 bg-slate-900/50'
      } p-6`}
    >
      {plan.popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-cyan-500 px-3 py-1 text-xs font-medium text-white">
          인기
        </div>
      )}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
        <div className="mt-2 text-3xl font-bold text-white">{plan.price}</div>
        <p className="mt-2 text-sm text-slate-400">{plan.description}</p>
      </div>
      <ul className="mb-6 space-y-3">
        {plan.features.map((feature, i) => (
          <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
            <CheckCircle className="h-4 w-4 text-cyan-500" />
            {feature}
          </li>
        ))}
      </ul>
      {plan.name === 'FREE' ? (
        <Link
          href="/register"
          className="block w-full rounded-lg border border-slate-700 py-3 text-center text-sm font-medium text-slate-300 hover:border-cyan-500 hover:text-white transition-colors"
        >
          {plan.cta}
        </Link>
      ) : (
        <button
          onClick={onSubscribe}
          disabled={processing}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-colors ${
            plan.popular
              ? 'bg-cyan-600 hover:bg-cyan-500 text-white disabled:bg-cyan-800'
              : 'border border-slate-700 text-slate-300 hover:border-cyan-500 hover:text-white disabled:opacity-50'
          }`}
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              처리중...
            </>
          ) : (
            plan.cta
          )}
        </button>
      )}
    </div>
  );
}

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryContent, setInquiryContent] = useState('');
  const [inquirySubmitting, setInquirySubmitting] = useState(false);

  const handleInquirySubmit = async () => {
    if (!inquiryName || !inquiryEmail || !inquiryContent) return;
    setInquirySubmitting(true);
    try {
      const res = await fetch('/api/public/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: inquiryName, email: inquiryEmail, content: inquiryContent }),
      });
      const data = await res.json();
      if (res.ok) {
        alert('문의가 등록되었습니다. 빠른 시간 내에 답변드리겠습니다.');
        setInquiryModalOpen(false);
        setInquiryName('');
        setInquiryEmail('');
        setInquiryContent('');
      } else {
        alert(data.error || '등록 실패');
      }
    } catch (err) {
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setInquirySubmitting(false);
    }
  };

  const handleSubscribe = async (planName: string) => {
    // 1. 로그인 상태 확인
    if (status === 'loading') return;

    if (!session) {
      // 로그인 모달 또는 리다이렉트
      setLoginModalOpen(true);
      return;
    }

    // 2. 이미 해당 플랜 이상이면 안내
    const userPlan = (session.user as any)?.plan || 'FREE';
    const planOrder: Record<string, number> = {
      FREE: 0,
      STANDARD: 1,
      PREMIUM: 2,
    };
    const currentLevel = planOrder[userPlan] ?? 0;
    const requestedLevel = planOrder[planName] ?? 0;

    if (currentLevel >= requestedLevel) {
      alert(`이미 ${userPlan} 플랜을 사용 중입니다. 더 높은 플랜을 선택해주세요.`);
      return;
    }

    // 3. 결제 사전검증 및 PayPal 주문 생성
    setProcessingPlan(planName);
    try {
      const res = await fetch('/api/payment/precheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planType: planName }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          setLoginModalOpen(true);
        } else {
          alert(data.error || '결제 준비 중 오류가 발생했습니다.');
        }
        return;
      }

      // 4. PayPal 승인 페이지로 이동
      if (data.approveUrl) {
        window.location.href = data.approveUrl;
      }
    } catch (err) {
      alert('결제 처리 중 오류가 발생했습니다.');
    } finally {
      setProcessingPlan(null);
    }
  };

  const handleLoginClick = () => {
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-cyan-500" />
            <span className="text-xl font-bold text-white">CERTLAB AI Inc.</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/demo" className="text-slate-300 hover:text-cyan-400 transition-colors">
              데모 체험
            </Link>
            <Link href="#pricing" className="text-slate-300 hover:text-cyan-400 transition-colors">
              요금제
            </Link>
            <Link href="#workflow" className="text-slate-300 hover:text-cyan-400 transition-colors">
              서비스 소개
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            {session ? (
              <>
                <span className="text-sm text-slate-400">
                  {session.user?.name}님 환영합니다
                </span>
                <Link
                  href="/dashboard"
                  className="text-sm text-cyan-400 hover:text-white transition-colors"
                >
                  대시보드
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="text-slate-300 hover:text-white transition-colors">
                  로그인
                </Link>
                <Link
                  href="/register"
                  className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  회원가입
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-navy-900/40 via-slate-950 to-slate-950" />
        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-cyan-950/50 border border-cyan-800 px-4 py-1.5 text-sm text-cyan-400">
              <Lock className="h-4 w-4" />
              <span>중소기업 보안의 새로운 기준</span>
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-white md:text-6xl lg:text-7xl">
              보안 전문가 없이도
              <span className="block text-cyan-400">ISMS-P 인증을 취득</span>
            </h1>
            <p className="mb-8 text-lg text-slate-400 md:text-xl">
              KISA 기술적 취약점 가이드 기반 자동화된 서버 진단, AI 기반 분석 보고서,
              ISMS-P/ISO 27001 컴플라이언스 매핑을 원스톱으로 제공합니다.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                무료로 시작하기
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 hover:text-white px-6 py-3 rounded-lg font-medium transition-colors"
              >
                데모 체험하기
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-20 bg-slate-900/50">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-white md:text-4xl">3단계 워크플로우</h2>
            <p className="mt-4 text-slate-400">간편하고 빠른 보안 진단 과정</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {workflows.map((item, index) => (
              <div
                key={index}
                className="relative rounded-xl border border-slate-800 bg-slate-900/50 p-6"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-900/30">
                  <item.icon className="h-6 w-6 text-cyan-400" />
                </div>
                <div className="mb-2 text-sm font-medium text-cyan-500">{item.step}</div>
                <h3 className="mb-2 text-xl font-semibold text-white">{item.title}</h3>
                <p className="text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-slate-900/50">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-white md:text-4xl">요금제</h2>
            <p className="mt-4 text-slate-400">비즈니스의 규모에 맞는 최적의 플랜</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {plans.map((plan, index) => (
              <PricingCard
                key={index}
                plan={plan}
                onSubscribe={() => handleSubscribe(plan.name)}
                processing={processingPlan === plan.name}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="rounded-2xl bg-gradient-to-r from-navy-900 to-cyan-900 p-8 md:p-12">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold text-white">지금 바로 시작하세요</h2>
              <p className="mt-4 text-slate-300">
                무료 플랜으로 첫 서버 진단을 경험해보세요.
                전문 보안 인력이 없어도 ISMS-P 인증을 받을 수 있습니다.
              </p>
              <Link
                href="/register"
                className="mt-8 inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-100 px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                무료로 시작하기
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Inquiry Section */}
      <section id="inquiry" className="py-20 bg-slate-900/50">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <h2 className="text-3xl font-bold text-white">1:1 문의</h2>
            <p className="mt-4 text-slate-400">
              로그인 없이도 문의하실 수 있습니다. 빠른 시간 내에 답변드리겠습니다.
            </p>
          </div>
          <div className="mx-auto max-w-lg rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">이름</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    value={inquiryName}
                    onChange={(e) => setInquiryName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-10 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                    placeholder="홍길동"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">이메일</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    value={inquiryEmail}
                    onChange={(e) => setInquiryEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-10 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                    placeholder="example@email.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">문의 내용</label>
                <textarea
                  value={inquiryContent}
                  onChange={(e) => setInquiryContent(e.target.value)}
                  rows={5}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  placeholder="문의하실 내용을 자세히 적어주세요."
                />
              </div>
              <button
                onClick={handleInquirySubmit}
                disabled={inquirySubmitting || !inquiryName || !inquiryEmail || !inquiryContent}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                {inquirySubmitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> 등록 중...</>
                ) : (
                  <><MessageSquare className="h-4 w-4" /> 문의 등록</>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/50 py-12">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-cyan-500" />
                <span className="text-lg font-bold text-white">CERTLAB AI Inc.</span>
              </div>
              <p className="mt-4 text-sm text-slate-400">
                중소기업 보안 진단 플랫폼
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-white">서비스</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link href="/demo" className="hover:text-cyan-400">데모 체험</Link></li>
                <li><Link href="#pricing" className="hover:text-cyan-400">요금제</Link></li>
                <li><Link href="#workflow" className="hover:text-cyan-400">서비스 소개</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-white">지원</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#inquiry" className="hover:text-cyan-400">1:1 문의</a></li>
                <li><a href="mailto:support@certlab.ai" className="hover:text-cyan-400">이메일 문의</a></li>
                <li><Link href="/login" className="hover:text-cyan-400">로그인</Link></li>
                <li><Link href="/register" className="hover:text-cyan-400">회원가입</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-white">법적 정보</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link href="/privacy-policy" className="hover:text-cyan-400">개인정보처리방침</Link></li>
                <li><Link href="/cookie-policy" className="hover:text-cyan-400">쿠키 정책</Link></li>
                <li><Link href="/terms-of-service" className="hover:text-cyan-400">이용약관</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-slate-800 pt-8 text-center text-sm text-slate-500">
            © 2026 CERTLAB AI Inc. All rights reserved.
          </div>
        </div>
      </footer>

      {/* 로그인 필요 모달 */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8">
            <h3 className="text-xl font-bold text-white mb-2">로그인이 필요합니다</h3>
            <p className="text-slate-400 mb-6">
              플랜 결제를 위해 로그인 후 이용해주세요.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setLoginModalOpen(false);
                  router.push('/login');
                }}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-lg font-medium transition-colors"
              >
                로그인하러 가기
              </button>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="flex-1 border border-slate-700 text-slate-300 hover:border-cyan-500 hover:text-white py-3 rounded-lg font-medium transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
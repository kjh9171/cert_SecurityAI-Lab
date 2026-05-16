'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Shield, Server, FileText, CheckCircle, ArrowRight, Lock, Brain, FileCheck,
  Loader2, CreditCard, MessageSquare, X, Mail, User, Zap, BarChart3,
  Clock, DollarSign, Database, TrendingUp, Award,
} from 'lucide-react';
import NoticeTicker from '@/components/NoticeTicker';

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

const coreValues = [
  {
    icon: Server,
    title: '자동화 진단',
    description: 'KISA 가이드 기반 스크립트로 클릭 한 번에 서버 취약점 탐지',
    bgClass: 'bg-cyan-900/20 border-cyan-800/30',
    iconClass: 'text-cyan-400',
  },
  {
    icon: Brain,
    title: 'AI 분석 보고서',
    description: '복잡한 로그 데이터는 그만, AI가 사람이 읽기 쉬운 언어로 요약',
    bgClass: 'bg-purple-900/20 border-purple-800/30',
    iconClass: 'text-purple-400',
  },
  {
    icon: FileCheck,
    title: '컴플라이언스 매핑',
    description: 'ISMS-P / ISO 27001 규정과 진단 결과를 1:1로 즉시 연결',
    bgClass: 'bg-green-900/20 border-green-800/30',
    iconClass: 'text-green-400',
  },
];

const trustBadges = [
  {
    title: 'KISA 100% 준수',
    description: '기술적 취약점 가이드를 완벽히 준수하는 진단 스크립트',
    icon: Award,
    colorClass: 'green-400',
    bgClass: 'bg-green-900/20 border-green-800/30',
  },
  {
    title: '데이터 즉시 파기',
    description: '업로드된 파일은 분석 완료 후 즉시 파기됩니다',
    icon: Database,
    colorClass: 'blue-400',
    bgClass: 'bg-blue-900/20 border-blue-800/30',
  },
  {
    title: '보안 암호화',
    description: '모든 데이터는 암호화되어 저장 및 전송됩니다',
    icon: Lock,
    colorClass: 'purple-400',
    bgClass: 'bg-purple-900/20 border-purple-800/30',
  },
];

const workflowSteps = [
  {
    step: '01',
    title: '스크립트 실행',
    subtitle: '다운로드하고 진단대상(서버)에 업로드하세요',
    description: 'KISA 기술적 취약점 가이드를 준수하는 최적화 스크립트를 서버에서 바로 실행합니다.',
    icon: Server,
  },
  {
    step: '02',
    title: '결과 업로드',
    subtitle: '진단한 결과파일을 서비스에 업로드 후 AI에게 맡기세요',
    description: '생성된 진단 파일을 업로드하면 AI가 수천 줄의 로그 중 핵심 취약점만 골라 분류합니다.',
    icon: FileText,
  },
  {
    step: '03',
    title: '보고서 확인',
    subtitle: '인증 준비 끝',
    description: '분석 보고서(분석요약, 진단대상별 상세분석결과, 매트릭스, 차트 등)와 함께 제공되는 ISMS-P 매핑 데이터를 통해 인증 문서 작성 시간을 80% 이상 단축하세요.',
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
          ? 'border-cyan-500 bg-slate-800/50 shadow-lg shadow-cyan-500/10'
          : 'border-slate-800 bg-slate-900/50'
      } p-6 transition-all hover:border-slate-700`}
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
            <CheckCircle className="h-4 w-4 text-cyan-500 shrink-0" />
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
    if (status === 'loading') return;

    if (!session) {
      setLoginModalOpen(true);
      return;
    }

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

      if (data.approveUrl) {
        window.location.href = data.approveUrl;
      }
    } catch (err) {
      alert('결제 처리 중 오류가 발생했습니다.');
    } finally {
      setProcessingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-cyan-500" />
              <span className="text-xl font-bold text-white">Ailly</span>
            </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/demo" className="text-slate-300 hover:text-cyan-400 transition-colors">
              진단 체험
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
                  {session.user?.name}님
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

      <NoticeTicker />

      {/* Hero Section */}
      <section className="relative overflow-hidden py-24 md:py-36">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/20 via-slate-950 to-slate-950" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgxNDgsIDE2MywgMTg0LCAwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40" />
        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-8 flex items-center justify-center gap-2 rounded-full bg-cyan-950/50 border border-cyan-800/50 px-4 py-1.5 text-sm text-cyan-400">
              <Shield className="h-4 w-4" />
              <span>KISA 기술적 취약점 가이드 100% 준수</span>
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-white md:text-6xl lg:text-7xl">
              보안 인증의 복잡함, <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                AI가 해결해 드립니다
              </span>
            </h1>
            <p className="mb-10 text-lg text-slate-400 max-w-2xl mx-auto">
              KISA 가이드 기반 자동 진단부터 AI 보고서 생성까지, <br/>
              정보보호 공시와 인증 준비 시간을 80% 이상 단축하세요.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-4 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-cyan-500/25"
              >
                지금 바로 무료 진단하기
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 hover:text-white px-6 py-4 rounded-xl font-medium transition-colors"
              >
                가이드 문서 보기
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-8 py-4 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-green-500/25"
              >
                진단 체험하기
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Value Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-white md:text-4xl">핵심 가치</h2>
            <p className="mt-4 text-slate-400">사용자에게 주는 '이익'을 강조합니다.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {coreValues.map((item, index) => (
              <div
                key={index}
                className="group rounded-xl border border-slate-800 bg-slate-900/30 p-8 transition-all hover:border-slate-700 hover:bg-slate-900/50"
              >
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border ${item.bgClass}">
                  <item.icon className={`h-7 w-7 ${item.iconClass}`} />
                </div>
                <h3 className="mb-3 text-xl font-semibold text-white">{item.title}</h3>
                <p className="text-slate-400 leading-relaxed">{item.description}</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-950/30 border border-cyan-800/30 px-2 py-0.5 text-xs text-cyan-400 mt-2">
                  KISA 100% 준수
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-20 bg-slate-900/30">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold text-white md:text-4xl">3단계로 끝나는 보안 진단</h2>
            <p className="mt-4 text-slate-400">나도 할 수 있겠는데? 이제 직접 확인하세요</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {workflowSteps.map((item, index) => (
              <div
                key={index}
                className="relative rounded-xl border border-slate-800 bg-slate-900/50 p-8"
              >
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-cyan-900/30 border border-cyan-800/30">
                  <item.icon className="h-7 w-7 text-cyan-400" />
                </div>
                <div className="mb-3 text-sm font-bold text-cyan-500">{item.step}</div>
                <h3 className="mb-2 text-xl font-semibold text-white">{item.title}</h3>
                <p className="mb-3 text-sm font-medium text-cyan-400/80">{item.subtitle}</p>
                <p className="text-slate-400 leading-relaxed">{item.description}</p>
                {index < workflowSteps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 text-slate-700">
                    <ArrowRight className="h-6 w-6" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold text-white md:text-4xl">신뢰할 수 있는 보안 서비스</h2>
            <p className="mt-4 text-slate-400">데이터의 공신력과 보안을 최우선으로 합니다</p>
          </div>

          {/* Trust Badges */}
          <div className="grid gap-6 md:grid-cols-3 mb-8">
            {trustBadges.map((badge, index) => (
              <div
                key={index}
                className={`flex items-start gap-4 rounded-xl border ${badge.bgClass} p-6`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border bg-slate-900/50">
                  <badge.icon className={`h-6 w-6 text-${badge.colorClass}`} />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">{badge.title}</h3>
                  <p className="text-sm text-slate-400">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Comparison Table */}
          <div className="max-w-3xl mx-auto mt-8">
            <h3 className="text-center text-lg font-semibold text-white mb-6">기존 방식 vs Ailly (에일리)</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="h-5 w-5 text-slate-400" />
                  <h4 className="font-semibold text-slate-300">기존 보안 컨설팅</h4>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-400">
                    <DollarSign className="h-4 w-4 text-red-400" />
                    <span className="text-lg font-bold text-red-400">2,000만원 이상</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock className="h-4 w-4 text-red-400" />
                    <span>3개월 이상 소요</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <User className="h-4 w-4 text-red-400" />
                    <span>전문 인력 필요</span>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-cyan-800/50 bg-cyan-950/20 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-5 w-5 text-cyan-400" />
                  <h4 className="font-semibold text-cyan-300">Ailly (에일리)</h4>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-cyan-400" />
                    <span className="text-lg font-bold text-cyan-400">월 구독료</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-cyan-400" />
                    <span>1일 내 완료</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-cyan-400" />
                    <span>누구나 가능</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-slate-900/30">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-white md:text-4xl">요금제</h2>
            <p className="mt-4 text-slate-400">비즈니스 규모에 맞는 최적의 플랜</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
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
          <div className="rounded-2xl bg-gradient-to-r from-cyan-900/40 to-blue-900/40 border border-cyan-800/30 p-8 md:p-12">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold text-white">지금 바로 시작하세요</h2>
              <p className="mt-4 text-slate-300">
                무료 플랜으로 첫 서버 진단을 경험해보세요.
                전문 보안 인력이 없어도 ISMS-P 인증을 받을 수 있습니다.
              </p>
              <Link
                href="/register"
                className="mt-8 inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-4 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-cyan-500/25"
              >
                무료로 시작하기
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Inquiry Section */}
      <section id="inquiry" className="py-20 bg-slate-900/30">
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
              <span className="text-lg font-bold text-white">Ailly</span>
            </div>
              <p className="mt-4 text-sm text-slate-400">
                중소기업 보안 진단 플랫폼
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-white">서비스</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link href="/demo" className="hover:text-cyan-400">진단 체험</Link></li>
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
                <li><Link href="/policies/privacy_policy" className="hover:text-cyan-400">개인정보처리방침</Link></li>
                <li><Link href="/policies/terms" className="hover:text-cyan-400">이용약관</Link></li>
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
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">로그인이 필요합니다</h3>
              <button onClick={() => setLoginModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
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

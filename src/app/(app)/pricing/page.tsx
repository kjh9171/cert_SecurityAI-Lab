import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Button } from '@/app/(app)/ui/Button';
import Link from 'next/link';

const EXCHANGE_RATE = 1380;

export default async function Pricing() {
  const session = await getServerSession(authOptions);
  const currentPlan = session?.user?.plan || 'FREE';

  const plans = [
    {
      name: 'Free',
      price: '$0',
      wonPrice: '₩0',
      period: '영구 무료',
      highlight: false,
      features: [
        { ok: true, text: '자산 등록 1개' },
        { ok: true, text: '스크립트 진단 1회' },
        { ok: true, text: 'AI 분석 1회' },
        { ok: true, text: '기본 대시보드' },
        { ok: false, text: 'ISMS-P Gap 분석' },
        { ok: false, text: '운영명세서 관리' },
        { ok: false, text: '보고서 서비스 (PDF)' },
      ],
      cta: currentPlan === 'FREE'
        ? { label: '현재 플랜', href: null, disabled: true, variant: 'outline' as const }
        : { label: '무료로 전환', href: null, disabled: false, variant: 'outline' as const },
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
        { ok: true, text: '팀 협업 (최대 3인)' },
        { ok: true, text: '정기 진단 예약' },
        { ok: false, text: '보고서 서비스 (PDF)' },
        { ok: false, text: 'ISMS-P Gap 분석' },
        { ok: false, text: '운영명세서 관리' },
        { ok: false, text: '전문가 컨설팅' },
      ],
      cta: currentPlan === 'PRO'
        ? { label: '현재 플랜', href: null, disabled: true, variant: 'outline' as const }
        : { label: '프로로 업그레이드', href: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN', disabled: false, variant: 'primary' as const },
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
        { ok: true, text: '365일/24시간 기술지원' },
        { ok: true, text: '화이트라벨 리포트' },
        { ok: true, text: '사용자 무제한' },
        { ok: true, text: '전담 매니저 배정' },
      ],
      cta: currentPlan === 'ENTERPRISE'
        ? { label: '현재 플랜', href: null, disabled: true, variant: 'outline' as const }
        : { label: '엔터프라이즈 구매', href: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2', disabled: false, variant: 'secondary' as const },
    },
  ];

  return (
    <div className="max-w-5xl mx-auto py-10 space-y-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-brand-primary mb-3">요금제 선택</h1>
        <p className="text-text-secondary text-lg">
          우리 회사 규모에 맞는 플랜으로 완벽한 보안 감사를 시작하세요.
        </p>
      </div>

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

            <h3 className="text-xl font-bold text-text-primary mb-1">{plan.name}</h3>
            <div className="mb-1">
              <span className="text-4xl font-extrabold text-brand-primary">{plan.price}</span>
              <span className="text-text-secondary ml-1">{plan.period}</span>
            </div>
            <div className="text-sm text-text-secondary mb-6">
              (환율 적용 약 {plan.wonPrice}/월)
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {plan.features.map((f, j) => (
                <li
                  key={j}
                  className={`flex items-start text-sm ${f.ok ? 'text-text-primary' : 'text-gray-400'}`}
                >
                  <span className={`mr-2 font-bold ${f.ok ? 'text-brand-accent' : 'text-gray-300'}`}>
                    {f.ok ? '✓' : '✗'}
                  </span>
                  {f.text}
                </li>
              ))}
            </ul>

            {plan.cta.href ? (
              <a href={plan.cta.href} target="_blank" rel="noopener noreferrer">
                <Button variant={plan.cta.variant} className="w-full">
                  {plan.cta.label}
                </Button>
              </a>
            ) : (
              <Button variant={plan.cta.variant} disabled={plan.cta.disabled} className="w-full">
                {plan.cta.label}
              </Button>
            )}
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
        <p className="text-center text-sm text-text-secondary mt-6 max-w-2xl mx-auto leading-relaxed">
          담당자가 보안 진단 스크립트를 다운로드하여 대상 시스템에서 실행한 후, 
          결과 텍스트를 업로드하면 AI가 분석하여 취약점과 조치 방안을 제공합니다. 
          운영명세서와 Gap 분석은 이용자가 서비스에서 직접 현황을 입력하면 
          저장 및 통계 분석하여 맞춤형 보고서로 제공합니다.
        </p>
      </div>

      <div className="text-center bg-white border border-gray-100 rounded-xl p-8">
        <h3 className="text-lg font-bold text-brand-primary mb-2">맞춤형 견적이 필요하신가요?</h3>
        <p className="text-text-secondary mb-4">
          대규모 조직 또는 특수 요구사항이 있으시면 문의해주세요.
        </p>
        <Link href="/inquiry">
          <Button variant="outline" className="bg-transparent">
            영업팀에 문의하기
          </Button>
        </Link>
      </div>
    </div>
  );
}

import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';

export default function Home() {
  const flowSteps = [
    { icon: '🖥️', title: '자산 선택', desc: '진단할 서버/네트워크 자산을 선택합니다.' },
    { icon: '📥', title: '스크립트 다운로드', desc: '자산 유형별 진단 스크립트를 다운로드합니다.' },
    { icon: '⚙️', title: '서버 실행', desc: '대상 서버에서 스크립트를 실행합니다.' },
    { icon: '📤', title: '결과 업로드', desc: '생성된 결과 파일을 업로드합니다.' },
    { icon: '🤖', title: 'AI 분석', desc: 'AI가 취약점을 분석하고 ISMS-P와 매핑합니다.' },
    { icon: '📄', title: '보고서', desc: '종합 보고서를 확인하고 다운로드합니다.' },
  ];

  return (
    <div className="min-h-screen bg-neutral-bg flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex-1">
        {/* 히어로 섹션 */}
        <div className="text-center py-24">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-brand-accent/10 text-brand-accent font-semibold text-sm mb-6 border border-brand-accent/20">
            🚀 KISA 기반 AI 보안 자동 진단 플랫폼
          </div>
          <h1 className="text-5xl font-extrabold text-brand-primary mb-6 leading-tight">
            보안을 쉽게,<br />
            <span className="text-brand-accent">신뢰를 빠르게</span>
          </h1>
          <p className="text-xl text-neutral-textSecondary mb-10 max-w-2xl mx-auto">
            자산 등록 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서<br />
            단 5단계로 회사의 보안 현황을 파악하세요.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link href="/auth/register">
              <Button variant="primary" className="text-lg h-14 px-10 shadow-lg">
                무료로 시작하기 →
              </Button>
            </Link>
            <Link href="/pricing-comparison">
              <Button variant="outline" className="text-lg h-14 px-10 bg-white shadow-sm">
                요금제 보기
              </Button>
            </Link>
          </div>
          <p className="text-sm text-neutral-textSecondary mt-4">
            신용카드 불필요 · 즉시 시작 · 무료 플랜 영구 제공
          </p>
        </div>

        {/* 핵심 흐름 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-16">
          <h2 className="text-2xl font-bold text-brand-primary mb-8 text-center">진단 흐름</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {flowSteps.map((step, i) => (
              <div key={i} className="text-center relative">
                <div className="text-4xl mb-3">{step.icon}</div>
                <h3 className="text-sm font-bold text-brand-primary mb-1">{step.title}</h3>
                <p className="text-xs text-neutral-textSecondary">{step.desc}</p>
                {i < flowSteps.length - 1 && (
                  <div className="hidden lg:block absolute top-6 -right-3 text-brand-accent text-lg">→</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 3가지 핵심 가치 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-24">
          {[
            {
              icon: '💰',
              title: '비용 절감',
              desc: '전통적인 보안 컨설팅 대비 80% 저렴한 비용으로 상시 모니터링 체계를 구축하세요.',
            },
            {
              icon: '⚡',
              title: '즉시 시작',
              desc: '복잡한 설치 없이 회원가입 후 5분 만에 첫 진단. AI가 자동으로 취약점을 분석합니다.',
            },
            {
              icon: '📋',
              title: 'ISMS-P 대응',
              desc: 'ISMS-P 인증 심사를 위한 갭 분석 리포트를 자동으로 생성하여 심사를 준비하세요.',
            },
          ].map((item, i) => (
            <div key={i} className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="text-4xl mb-4">{item.icon}</div>
              <h3 className="text-xl font-bold mb-3 text-brand-primary">{item.title}</h3>
              <p className="text-neutral-textSecondary leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* 플랜 미리보기 */}
        <div className="bg-gradient-to-r from-brand-primary to-brand-accent rounded-2xl p-10 text-white text-center mb-16">
          <h2 className="text-2xl font-bold mb-4">지금 바로 시작하세요</h2>
          <p className="text-white/80 mb-6 max-w-xl mx-auto">
            Free 플랜으로 자산 1개, 진단 1회를 무료로 체험하세요.<br />
            Pro 플랜으로 업그레이드하면 무제한 진단과 보고서 서비스를 이용할 수 있습니다.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link href="/auth/register">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-brand-primary text-lg h-14 px-10">
                무료 가입
              </Button>
            </Link>
            <Link href="/pricing-comparison">
              <Button className="border-white text-white hover:bg-white hover:text-brand-primary text-lg h-14 px-10">
                요금제 비교
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* 푸터 */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-center md:text-left">
              <p className="text-sm font-bold text-brand-primary">CERT SecuAudit</p>
              <p className="text-xs text-neutral-textSecondary mt-1">
                KISA 기반 AI 보안 자동 진단 플랫폼
              </p>
            </div>
            <div className="flex gap-6 text-xs text-neutral-textSecondary">
              <Link href="/pricing-comparison" className="hover:text-brand-accent transition">
                요금제
              </Link>
              <Link href="/terms" className="hover:text-brand-accent transition">
                이용약관
              </Link>
              <Link href="/privacy" className="hover:text-brand-accent transition">
                개인정보처리방침
              </Link>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400">
              © 2026 CERT SecuAudit. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

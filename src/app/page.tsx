import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-bg">
      <Navbar />
      
      {/* 히어로 섹션 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-24">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-brand-accent/10 text-brand-accent font-semibold text-sm mb-6 border border-brand-accent/20">
            🚀 KISA 기반 AI 보안 자동 진단 플랫폼
          </div>
          <h1 className="text-5xl font-extrabold text-brand-primary mb-6 leading-tight">
            보안을 쉽게,<br />
            <span className="text-brand-accent">신뢰를 빠르게</span>
          </h1>
          <p className="text-xl text-neutral-textSecondary mb-10 max-w-2xl mx-auto">
            중소기업과 스타트업을 위한 ISMS-P 기반 AI 자동 보안 진단.<br />
            단 5분 만에 회사의 보안 현황을 파악하세요.
          </p>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link href="/auth/register">
              <Button variant="primary" className="text-lg h-14 px-10 shadow-lg">
                무료로 진단 시작하기 →
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="text-lg h-14 px-10 bg-white shadow-sm">
                요금제 보기
              </Button>
            </Link>
          </div>
          <p className="text-sm text-neutral-textSecondary mt-4">
            신용카드 불필요 · 즉시 시작 · 무료 플랜 영구 제공
          </p>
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
      </main>
    </div>
  );
}

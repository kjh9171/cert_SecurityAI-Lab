import LoginPanel from './LoginPanel';

const flowSteps = [
  { icon: '🖥️', title: '자산 선택', desc: '진단할 서버/네트워크 자산을 선택' },
  { icon: '📥', title: '스크립트 다운로드', desc: '자산 유형별 진단 스크립트 다운로드' },
  { icon: '⚙️', title: '서버 실행', desc: '대상 서버에서 스크립트 실행' },
  { icon: '📤', title: '결과 업로드', desc: '결과 파일 업로드' },
  { icon: '🤖', title: 'AI 분석', desc: 'AI 취약점 분석 + ISMS-P 매핑' },
  { icon: '📄', title: '보고서', desc: '종합 보고서 확인 및 다운로드' },
];

const values = [
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: '비용 절감',
    desc: '전통적인 보안 컨설팅 대비 80% 저렴한 비용으로 상시 모니터링 체계를 구축하세요.',
    color: 'from-emerald-400/20 to-emerald-500/5',
    border: 'border-emerald-500/10',
    iconColor: 'text-emerald-400',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
    title: '즉시 시작',
    desc: '복잡한 설치 없이 회원가입 후 5분 만에 첫 진단. AI가 자동으로 취약점을 분석합니다.',
    color: 'from-cyan-400/20 to-cyan-500/5',
    border: 'border-cyan-500/10',
    iconColor: 'text-cyan-400',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    title: 'ISMS-P 대응',
    desc: 'ISMS-P 인증 심사를 위한 갭 분석 리포트를 자동 생성하여 심사를 준비하세요.',
    color: 'from-violet-400/20 to-violet-500/5',
    border: 'border-violet-500/10',
    iconColor: 'text-violet-400',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#050B16] flex">
      {/* ── Left Panel: Brand + Features ── */}
      <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col relative overflow-hidden">
        {/* Background gradient mesh */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#050B16] via-[#0A1628] to-[#0D1F3C]" />
        <div className="absolute top-1/4 -left-20 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 -right-20 w-[300px] h-[300px] bg-blue-600/5 rounded-full blur-[100px]" />

        <div className="relative z-10 flex flex-col h-full px-12 xl:px-16 py-10 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <span className="text-lg font-bold text-white tracking-tight">CERT SecuAudit</span>
              <p className="text-[10px] text-slate-500 -mt-0.5">KISA 기반 AI 보안 진단</p>
            </div>
          </div>

          {/* Hero */}
          <div className="mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px] font-semibold mb-4">
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
              KISA ISMS-P 기반 AI 자동 진단
            </div>
            <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight mb-4">
              보안을 쉽게,
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">신뢰를 빠르게</span>
            </h1>
            <p className="text-base text-slate-400 max-w-lg leading-relaxed">
              자산 등록 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서
              <br />
              단 5단계로 회사의 보안 현황을 파악하세요.
            </p>
          </div>

          {/* 6-step Flow - Horizontal */}
          <div className="mb-10">
            <h2 className="text-xs font-bold text-slate-500 tracking-widest uppercase mb-4">진단 흐름</h2>
            <div className="grid grid-cols-3 xl:grid-cols-6 gap-3">
              {flowSteps.map((step, i) => (
                <div key={i} className="relative group">
                  <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 text-center hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-300">
                    <div className="text-2xl mb-2">{step.icon}</div>
                    <p className="text-[11px] font-bold text-slate-300 mb-0.5">{step.title}</p>
                    <p className="text-[9px] text-slate-500 leading-tight">{step.desc}</p>
                  </div>
                  {i < flowSteps.length - 1 && (
                    <div className="hidden xl:block absolute -right-2 top-1/2 -translate-y-1/2 text-slate-600 text-xs">
                      →
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Value Props */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            {values.map((v, i) => (
              <div key={i} className={`bg-gradient-to-br ${v.color} ${v.border} border rounded-xl p-5`}>
                <div className={`${v.iconColor} mb-3`}>{v.icon}</div>
                <h3 className="text-sm font-bold text-white mb-1">{v.title}</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>

          {/* Trust */}
          <div className="mt-auto flex items-center gap-6 text-xs text-slate-600 border-t border-white/[0.04] pt-6">
            <span className="font-medium text-slate-500">신뢰받는 기업</span>
            <div className="flex items-center gap-4">
              {['중소벤처기업부', 'KISA', '정보보호협회'].map((org) => (
                <span key={org} className="text-slate-700 text-[10px] tracking-wider">{org}</span>
              ))}
            </div>
            <span className="ml-auto text-slate-700 text-[10px]">⏰ 무료 플랜 영구 제공</span>
          </div>
        </div>
      </div>

      {/* ── Right Panel: Login ── */}
      <div className="w-full lg:w-[45%] xl:w-[42%] bg-[#060D1C] lg:border-l border-white/[0.04] flex items-center justify-center min-h-screen">
        <div className="w-full max-w-md">
          <LoginPanel />
        </div>
      </div>

      {/* ── Mobile: stacked layout ── */}
      <div className="lg:hidden fixed inset-0 overflow-y-auto bg-[#050B16]">
        <div className="p-6 pb-32">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-8 pt-4">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <span className="text-lg font-bold text-white">CERT SecuAudit</span>
              <p className="text-[10px] text-slate-500">KISA 기반 AI 보안 자동 진단</p>
            </div>
          </div>

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px] font-semibold mb-4">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
            KISA ISMS-P 기반 AI 자동 진단
          </div>

          {/* Hero */}
          <h1 className="text-3xl font-extrabold text-white leading-tight mb-2">
            보안을 쉽게,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">신뢰를 빠르게</span>
          </h1>
          <p className="text-sm text-slate-400 mb-6">단 5단계로 회사의 보안 현황을 파악하세요.</p>

          {/* Flow steps on mobile */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {flowSteps.map((step, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3 text-center">
                <div className="text-xl mb-1">{step.icon}</div>
                <p className="text-[10px] font-bold text-slate-300">{step.title}</p>
              </div>
            ))}
          </div>

          {/* Value props on mobile */}
          <div className="space-y-3 mb-6">
            {values.map((v, i) => (
              <div key={i} className={`bg-gradient-to-br ${v.color} ${v.border} border rounded-lg p-4 flex gap-3`}>
                <div className={`${v.iconColor} shrink-0 mt-0.5`}>{v.icon}</div>
                <div>
                  <h3 className="text-sm font-bold text-white">{v.title}</h3>
                  <p className="text-[11px] text-slate-400">{v.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Login panel on mobile */}
          <div className="bg-[#060D1C] border border-white/[0.06] rounded-2xl overflow-hidden">
            <LoginPanel />
          </div>
        </div>
      </div>
    </div>
  );
}

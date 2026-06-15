// src/components/landing/HeroSection.tsx
"use client";

import Link from "next/link";
import { icons } from "./Icons";
import NoticePreview from "./NoticePreview";

// Data (copied from original page.tsx)
const flowSteps = [
  { icon: 'server', title: '자산 선택', desc: '진단할 서버/네트워크 자산을 선택' },
  { icon: 'download', title: '스크립트 다운로드', desc: '자산 유형별 진단 스크립트 다운로드' },
  { icon: 'terminal', title: '서버 실행', desc: '대상 서버에서 스크립트 실행' },
  { icon: 'upload', title: '결과 업로드', desc: '결과 파일 업로드' },
  { icon: 'ai', title: 'AI 분석', desc: 'AI 취약점 분석 + ISMS-P 매핑' },
  { icon: 'report', title: '보고서', desc: '종합 보고서 확인 및 다운로드' },
];

const values = [
  {
    icon: 'cost',
    title: '비용 절감',
    desc: '전통적인 보안 컨설팅 대비 80% 저렴한 비용으로 상시 모니터링 체계를 구축하세요.*',
    from: 'from-amber-500/20',
    to: 'to-orange-500/20',
    iconColor: 'text-amber-400',
  },
  {
    icon: 'zap',
    title: '즉시 시작',
    desc: '복잡한 설치 없이 회원가입 후 5분 만에 첫 진단. AI가 자동으로 취약점을 분석합니다.',
    from: 'from-cyan-500/20',
    to: 'to-blue-500/20',
    iconColor: 'text-cyan-400',
  },
  {
    icon: 'shield',
    title: 'ISMS-P 대응',
    desc: 'ISMS-P 인증 심사를 위한 갭 분석 리포트를 자동 생성하여 심사를 준비하세요.',
    from: 'from-emerald-500/20',
    to: 'to-teal-500/20',
    iconColor: 'text-emerald-400',
  },
];

export default function HeroSection() {
  return (
    <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#050B16] via-[#0A1628] to-[#0D1F3C]" />
      <div className="absolute top-1/4 -left-20 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 -right-20 w-[300px] h-[300px] bg-blue-600/5 rounded-full blur-[100px]" />

      <div className="relative z-10 flex flex-col h-full px-12 xl:px-16 py-10 overflow-y-auto">
        {/* Brand + Navigation */}
        <div className="flex items-center gap-3 mb-12">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <span className="text-lg font-bold text-white tracking-tight">CERT SecurityAI Lab</span>
            <p className="text-[10px] text-slate-500 -mt-0.5">KISA 기반 AI 보안 진단</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/auth/login" className="text-sm text-slate-300 hover:text-cyan-400 transition-colors font-medium">로그인</Link>
            <Link href="/auth/register" className="text-sm px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-white font-semibold transition-colors">시작하기</Link>
            <span className="text-[10px] text-cyan-400 bg-cyan-400/10 px-1.5 py-0.5 rounded font-semibold border border-cyan-400/20">Beta</span>
          </div>
        </div>

        {/* Hero */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px] font-semibold mb-5">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
            KISA ISMS-P 기반 AI 자동 진단
          </div>
          <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight mb-4 tracking-tight">
            보안을 쉽게,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">신뢰를 빠르게</span>
          </h1>
          <p className="text-base text-slate-300 max-w-lg leading-relaxed tracking-wide">
            자산 등록 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서
            <br />
            단 5단계로 회사의 보안 현황을 파악하세요.
          </p>
          <div className="flex items-center gap-3 mt-5">
            <Link href="/auth/register" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm transition-all duration-200 shadow-lg shadow-cyan-500/20">
              무료 시작하기
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
            </Link>
            <Link href="/pricing-comparison" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-400/40 text-slate-300 hover:text-cyan-400 font-medium text-sm transition-all duration-200">
              요금제 보기
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" /></svg>
            </Link>
          </div>
        </div>

        {/* Trust Metrics */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { value: '50+', label: '도입 기업', desc: '국내 중기업 및 스타트업' },
            { value: '1,000+', label: '취약점 분석', desc: 'AI 기반 자동 진단 완료' },
            { value: '99.9%', label: '서비스 가동률', desc: '안정적인 SaaS 환경' },
          ].map((m, i) => (
            <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 text-center">
              <div className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">{m.value}</div>
              <div className="text-xs font-bold text-white mt-1">{m.label}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{m.desc}</div>
            </div>
          ))}
        </div>

        {/* 6‑Step Flow */}
        <div className="mb-12">
          <h2 className="text-xs font-bold text-slate-500 tracking-widest uppercase mb-5">진단 흐름</h2>
          <div className="grid grid-cols-3 xl:grid-cols-6 gap-3">
            {flowSteps.map((step, i) => (
              <div key={i} className="relative group">
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-5 text-center hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-300">
                  <div className="mb-3 flex justify-center">{icons[step.icon as keyof typeof icons]}</div>
                  <p className="text-[11px] font-bold text-slate-300 mb-0.5">{step.title}</p>
                  <p className="text-[9px] text-slate-500 leading-tight">{step.desc}</p>
                </div>
                {i < flowSteps.length - 1 && (
                  <div className="hidden xl:block absolute -right-2 top-1/2 -translate-y-1/2 text-slate-600 text-xs">→</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Core Values */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {values.map((v, i) => (
            <div key={i} className={`bg-gradient-to-br ${v.from} ${v.to} border border-white/[0.06] rounded-xl p-5`)}>
              <div className={`${v.iconColor} mb-3`}>{{ /* render icon */ }}{icons[v.icon as keyof typeof icons]}</div>
              <h3 className="text-sm font-bold text-white mb-1">{v.title}</h3>
              <p className="text-[11px] text-slate-300 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>

        {/* Footnote */}
        <p className="text-[10px] text-slate-600 -mt-5 mb-8">* 업계 평균 대비 AI 기반 자동 진단 도입 시 예상 절감률입니다.</p>

        {/* Notice Preview */}
        <NoticePreview />
      </div>
    </div>
  );
}

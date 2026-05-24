'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

/* ───────── 데이터 ───────── */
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
    icon: '💰',
    title: '비용 절감',
    desc: '전통적인 보안 컨설팅 대비 80% 저렴한 비용으로 상시 모니터링 체계를 구축하세요.',
    from: 'from-amber-500/20',
    to: 'to-orange-500/20',
    iconColor: 'text-amber-400',
  },
  {
    icon: '⚡',
    title: '즉시 시작',
    desc: '복잡한 설치 없이 회원가입 후 5분 만에 첫 진단. AI가 자동으로 취약점을 분석합니다.',
    from: 'from-cyan-500/20',
    to: 'to-blue-500/20',
    iconColor: 'text-cyan-400',
  },
  {
    icon: '📋',
    title: 'ISMS-P 대응',
    desc: 'ISMS-P 인증 심사를 위한 갭 분석 리포트를 자동 생성하여 심사를 준비하세요.',
    from: 'from-emerald-500/20',
    to: 'to-teal-500/20',
    iconColor: 'text-emerald-400',
  },
];

interface Notice {
  id: string;
  title: string;
  createdAt: string;
}

/* ───────── 공지사항 프리뷰 (클라이언트 컴포넌트) ───────── */
function NoticePreview() {
  const [notices, setNotices] = useState<Notice[]>([]);

  useEffect(() => {
    fetch('/api/notices?limit=3')
      .then((r) => r.json())
      .then((data) => setNotices(Array.isArray(data) ? data : data.notices ?? []))
      .catch(() => {});
  }, []);

  if (notices.length === 0) return null;

  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-white text-3xl font-bold">공지사항</h2>
          <div className="mx-auto mt-3 h-1 w-16 rounded bg-gradient-to-r from-cyan-400 to-blue-500" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {notices.map((notice) => (
            <Link
              key={notice.id}
              href="/notices"
              className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-5 hover:border-[rgba(0,212,255,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all duration-200"
            >
              <p className="text-white font-semibold text-sm line-clamp-2">{notice.title}</p>
              <p className="text-slate-500 text-xs mt-3">
                {new Date(notice.createdAt).toLocaleDateString('ko-KR')}
              </p>
            </Link>
          ))}
        </div>
        <div className="text-center mt-8">
          <Link
            href="/notices"
            className="text-cyan-400 text-sm hover:text-cyan-300 transition-colors"
          >
            전체 공지사항 보기 →
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ───────── 푸터 (Section 2-7) ───────── */
function Footer() {
  const footerLinks = {
    서비스: ['요금제 비교', '공지사항', '문의하기', '무료 시작하기'],
    법적고지: ['이용약관', '개인정보처리방침', '보안 정책'],
  };

  return (
    <footer className="bg-[#070B14] border-t border-[rgba(0,212,255,0.08)] py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="text-white font-bold text-lg">CERT SecuAudit</span>
            </div>
            <p className="text-slate-500 text-sm mt-2">KISA 기반 AI 보안 자동 진단 플랫폼</p>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-xs text-slate-500 uppercase tracking-widest mb-3">{category}</h4>
              <ul className="space-y-2">
                {links.map((link) => {
                  const href =
                    link === '요금제 비교' ? '/pricing-comparison' :
                    link === '공지사항' ? '/notices' :
                    link === '문의하기' ? '/contact' :
                    link === '무료 시작하기' ? '/auth/register' :
                    link === '이용약관' ? '/terms' :
                    link === '개인정보처리방침' ? '/privacy' :
                    link === '보안 정책' ? '/privacy' : '/';
                  return (
                    <li key={link}>
                      <Link href={href} className="text-slate-400 hover:text-cyan-400 text-sm transition-colors">
                        {link}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {/* Contact */}
          <div>
            <h4 className="text-xs text-slate-500 uppercase tracking-widest mb-3">고객지원</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>📧 support@cert-secuaudit.com</li>
              <li>💬 텔레그램 @certsecuaudit</li>
              <li>🕐 평일 09:00–18:00 (KST)</li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-[rgba(255,255,255,0.05)] mt-8 pt-8 flex flex-col md:flex-row justify-between gap-2">
          <p className="text-slate-600 text-xs">
            © 2026 CERT Security Lab (주서트). All rights reserved.
          </p>
          <p className="text-slate-600 text-xs">
            사업자등록번호 000-00-00000 | 대표: [이름]
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ───────── 네비게이션 바 (Section 2-1) ───────── */
function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-[#0A0E1A]/90 backdrop-blur-md border-b border-[rgba(0,212,255,0.1)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <span className="text-white font-bold text-xl tracking-tight" style={{ fontFamily: "'Rajdhani', sans-serif" }}>
              CERT SecuAudit
            </span>
            <sup className="text-[10px] text-cyan-400 bg-cyan-400/20 px-1.5 rounded font-semibold">2.0</sup>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-6">
            {['요금제', '공지사항', '문의'].map((item) => {
              const href =
                item === '요금제' ? '/pricing-comparison' :
                item === '공지사항' ? '/notices' :
                '/contact';
              return (
                <Link
                  key={item}
                  href={href}
                  className="text-slate-400 hover:text-cyan-400 transition-colors text-sm"
                >
                  {item}
                </Link>
              );
            })}
          </div>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" className="text-slate-300 hover:text-white text-sm">
                로그인
              </Button>
            </Link>
            <Link href="/auth/register">
              <Button variant="primary" className="text-sm">
                무료 시작하기
              </Button>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden text-slate-400 hover:text-white transition-colors"
            aria-label="메뉴 열기"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden py-4 space-y-3 border-t border-[rgba(0,212,255,0.08)]">
            {['요금제', '공지사항', '문의'].map((item) => {
              const href =
                item === '요금제' ? '/pricing-comparison' :
                item === '공지사항' ? '/notices' :
                '/contact';
              return (
                <Link
                  key={item}
                  href={href}
                  className="block text-slate-400 hover:text-cyan-400 transition-colors text-sm px-2 py-1"
                  onClick={() => setMobileOpen(false)}
                >
                  {item}
                </Link>
              );
            })}
            <hr className="border-[rgba(255,255,255,0.05)]" />
            <Link href="/auth/login" className="block text-slate-300 hover:text-white text-sm px-2 py-1" onClick={() => setMobileOpen(false)}>
              로그인
            </Link>
            <Link href="/auth/register" className="block text-cyan-400 hover:text-cyan-300 text-sm px-2 py-1 font-semibold" onClick={() => setMobileOpen(false)}>
              무료 시작하기
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

/* ───────── 메인 페이지 ───────── */
export default function Home() {
  return (
    <div className="min-h-screen bg-[#0A0E1A]">
      {/* 그리드 오버레이 패턴 */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(0,212,255,0.04) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <PublicNavbar />

      <main className="relative">
        {/* ── Section 1: Hero ── */}
        <section className="relative min-h-screen flex items-center pt-24 pb-20 overflow-hidden">
          {/* 배경 글로우 */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(0,212,255,0.08) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium tracking-wide mb-6">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              KISA 기반 AI 보안 자동 진단 플랫폼
            </div>

            {/* Headline */}
            <h1
              className="text-5xl lg:text-6xl font-bold leading-tight mb-6"
              style={{ fontFamily: "'Rajdhani', sans-serif" }}
            >
              <span className="text-white">보안을 쉽게,</span>
              <br />
              <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                신뢰를 빠르게
              </span>
            </h1>

            <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed mb-8">
              자산 등록 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서
              <br />
              단 5단계로 회사의 보안 현황을 파악하세요.
            </p>

            {/* CTA buttons */}
            <div className="flex gap-4 justify-center flex-wrap">
              <Link href="/auth/register">
                <Button variant="primary" size="lg">
                  무료로 시작하기 →
                </Button>
              </Link>
              <Link href="/pricing-comparison">
                <Button variant="secondary" size="lg">
                  요금제 보기
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Section 2: 6-Step Flow ── */}
        <section className="py-20 bg-[#0F1629]/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-white text-3xl font-bold text-center">
              진단 흐름
            </h2>
            <div className="mx-auto mt-3 h-1 w-16 rounded bg-gradient-to-r from-cyan-400 to-blue-500" />

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-12">
              {flowSteps.map((step, i) => (
                <div
                  key={i}
                  className="relative bg-[#0F1629] border border-[rgba(0,212,255,0.1)] rounded-xl p-5 text-center hover:border-[rgba(0,212,255,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all duration-200"
                >
                  {/* Number badge */}
                  <div className="absolute top-3 left-3 w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs flex items-center justify-center font-mono">
                    {i + 1}
                  </div>
                  {/* Icon */}
                  <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-2xl mx-auto mb-3">
                    {step.icon}
                  </div>
                  <p className="text-white font-semibold text-sm">{step.title}</p>
                  <p className="text-slate-500 text-xs mt-1 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Section 3: Core Values ── */}
        <section className="py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {values.map((v, i) => (
                <div
                  key={i}
                  className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-6 hover:border-[rgba(0,212,255,0.3)] transition-all duration-200"
                >
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${v.from} ${v.to} flex items-center justify-center text-2xl ${v.iconColor}`}>
                    {v.icon}
                  </div>
                  <h3 className="text-white font-bold text-lg mt-4">{v.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed mt-2">{v.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Section 4: Notice Preview ── */}
        <NoticePreview />

        {/* ── Section 5: CTA Banner ── */}
        <section className="py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-gradient-to-r from-cyan-500/10 to-blue-600/10 border border-[rgba(0,212,255,0.15)] rounded-2xl py-16 text-center">
              <h2 className="text-white text-3xl font-bold">지금 바로 시작하세요</h2>
              <p className="text-slate-400 mt-3 mb-8">
                Free 플랜으로 자산 1개, 진단 1회를 무료로 체험하세요.
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Link href="/auth/register">
                  <Button variant="primary" size="lg">
                    무료 가입
                  </Button>
                </Link>
                <Link href="/pricing-comparison">
                  <Button variant="secondary" size="lg">
                    요금제 비교
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

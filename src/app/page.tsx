'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import LoginPanel from './LoginPanel';
import NoticePopup from './components/NoticePopup';
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';

/* ─── SVG Icons (monotone, no emoji) ─── */
const icons = {
  server: <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 17.25v-.228a4.5 4.5 0 00-.12-1.03l-2.268-9.64a3.375 3.375 0 00-3.285-2.602H7.923a3.375 3.375 0 00-3.285 2.602l-2.268 9.64a4.5 4.5 0 00-.12 1.03v.228m19.5 0a3 3 0 01-3 3H5.25a3 3 0 01-3-3m19.5 0a3 3 0 00-3-3H5.25a3 3 0 00-3 3m16.5 0h.008v.008h-.008v-.008zm-3 0h.008v.008h-.008v-.008z" /></svg>,
  download: <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>,
  terminal: <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0021 18V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v12a2.25 2.25 0 002.25 2.25z" /></svg>,
  upload: <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>,
  ai: <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" /></svg>,
  report: <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>,
  cost: <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  zap: <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>,
  shield: <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>,
  bell: <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>,
  mail: <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>,
  clock: <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  external: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>,
  youtube: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>,
  chevronDown: <svg className="w-4 h-4 transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>,
};

/* ───────── 데이터 ───────── */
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

interface Notice {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

/* ───────── 공지사항 프리뷰 ───────── */
function NoticePreview() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetch('/api/notices?limit=3')
      .then((r) => r.json())
      .then((data) => setNotices(Array.isArray(data) ? data : data.notices ?? []))
      .catch(() => { });
  }, []);

  if (notices.length === 0) return null;

  return (
    <>
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold text-slate-500 tracking-widest uppercase flex items-center gap-2">
            {icons.bell}
            공지사항
          </h2>
          <Link href="/notices" className="text-cyan-400 text-xs hover:text-cyan-300 transition-colors">
            전체 보기 →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {notices.map((notice) => (
            <div
              key={notice.id}
              onClick={() => {
                setSelectedNotice(notice);
                setIsModalOpen(true);
              }}
              className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 cursor-pointer hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-200"
            >
              <p className="text-white font-semibold text-sm line-clamp-2">{notice.title}</p>
              <p className="text-slate-500 text-xs mt-2">
                {new Date(notice.createdAt).toLocaleDateString('ko-KR')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {isModalOpen && selectedNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/[0.5]">
          <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl w-[90%] max-w-2xl p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-white">{selectedNotice.title}</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-300 hover:text-cyan-400 transition-colors"
              >
                ×
              </button>
            </div>
            <p className="text-slate-500 text-xs mb-2">
              {new Date(selectedNotice.createdAt).toLocaleDateString('ko-KR')}
            </p>
            <NoticeHtmlContent html={selectedNotice.content} />
          </div>
        </div>
      )}
    </>
  );
}

/* ───────── 푸터 ───────── */
function Footer() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <footer className="bg-[#070B14] border-t border-white/[0.04] py-16 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="text-white font-bold text-lg">CERT SecurityAI Lab</span>
            </div>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed">
              KISA 기반 AI 보안 자동 진단 플랫폼
            </p>
          </div>

          {[
            {
              category: '서비스', links: [
                { label: '요금제 비교', href: '/pricing-comparison' },
                { label: '공지사항', href: '/notices' },
                { label: '문의하기', href: '/contact' },
                { label: '무료 시작하기', href: '/auth/register' },
              ]
            },
            {
              category: '법적고지', links: [
                { label: '이용약관', href: '/terms' },
                { label: '개인정보처리방침', href: '/privacy' },
              ]
            },
          ].map(({ category, links }) => (
            <div key={category}>
              <h4 className="text-xs text-slate-500 uppercase tracking-widest mb-3">{category}</h4>
              <ul className="space-y-2">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <Link href={href} className="text-slate-300 hover:text-cyan-400 text-sm transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="relative">
            <h4 className="text-xs text-slate-500 uppercase tracking-widest mb-3">고객지원</h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                {icons.mail}
                <span>gimjonghwan319@gmail.com</span>
              </li>
              <li className="flex items-center gap-2">
                {icons.clock}
                <span>평일 09:00–18:00 (KST)</span>
              </li>
              <li>
                <Link href="/contact" className="hover:text-cyan-400 transition-colors flex items-center gap-2">
                  {icons.mail}
                  고객센터 문의하기
                </Link>
              </li>
              {isOpen && (
                <>
                  <li>
                    <a href="https://certlab.gimjonghwan319.workers.dev/" target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 transition-colors">
                      {icons.external}
                      <span>홈페이지</span>
                    </a>
                  </li>
                  <li>
                    <a href="https://www.youtube.com/@zerotrust-AI-Lab" target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 transition-colors">
                      {icons.youtube}
                      <span>유튜브 채널</span>
                    </a>
                  </li>
                </>
              )}
            </ul>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="mt-3 flex items-center gap-1 text-sm text-slate-400 hover:text-cyan-400 transition-colors focus:outline-none"
            >
              <span>더보기</span>
              <span className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                ▾
              </span>
            </button>
          </div>
        </div>

        <div className="border-t border-white/[0.04] mt-10 pt-8">
          <p className="text-slate-600 text-xs leading-relaxed">
            © 2026 CERT SecurityAI Lab. All rights reserved.
            <br />
            <span className="text-slate-600/60">
              KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ───────── 메인 페이지 ───────── */
export default function Home() {
  return (
    <div className="min-h-screen bg-[#050B16] flex flex-col">
      <div className="flex flex-1">
        {/* ========== Left Panel: Brand + Features ========== */}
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
                <Link
                  href="/auth/login"
                  className="text-sm text-slate-300 hover:text-cyan-400 transition-colors font-medium"
                >
                  로그인
                </Link>
                <Link
                  href="/auth/register"
                  className="text-sm px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-white font-semibold transition-colors"
                >
                  시작하기
                </Link>
                <span className="text-[10px] text-cyan-400 bg-cyan-400/10 px-1.5 py-0.5 rounded font-semibold border border-cyan-400/20">
                  Beta
                </span>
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
                <Link
                  href="/auth/register"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm transition-all duration-200 shadow-lg shadow-cyan-500/20"
                >
                  무료 시작하기
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
                </Link>
                <Link
                  href="/pricing-comparison"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-400/40 text-slate-300 hover:text-cyan-400 font-medium text-sm transition-all duration-200"
                >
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

            {/* 6-Step Flow */}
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
                <div key={i} className={`bg-gradient-to-br ${v.from} ${v.to} border border-white/[0.06] rounded-xl p-5`}>
                  <div className={`${v.iconColor} mb-3`}>
                    {icons[v.icon as keyof typeof icons]}
                  </div>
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

        {/* ========== Right Panel: Login ========== */}
        <div className="w-full lg:w-[45%] xl:w-[42%] bg-[#060D1C] lg:border-l border-white/[0.04] flex items-center justify-center min-h-screen">
          <div className="w-full max-w-md">
            <LoginPanel />
          </div>
        </div>
      </div>

      {/* ========== Mobile: stacked layout ========== */}
      <div className="lg:hidden">
        <div className="p-6 pb-32">
          <div className="flex items-center gap-3 mb-8 pt-4">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <span className="text-lg font-bold text-white">CERT SecurityAI Lab</span>
              <p className="text-[10px] text-slate-500">KISA 기반 AI 보안 자동 진단</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/auth/login"
                className="text-xs text-slate-300 hover:text-cyan-400 transition-colors font-medium"
              >
                로그인
              </Link>
              <Link
                href="/auth/register"
                className="text-xs px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-white font-semibold transition-colors"
              >
                시작하기
              </Link>
              <span className="text-[9px] text-cyan-400 bg-cyan-400/10 px-1 py-0.5 rounded font-semibold border border-cyan-400/20">
                Beta
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px] font-semibold mb-4">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
            KISA ISMS-P 기반 AI 자동 진단
          </div>

          <h1 className="text-3xl font-extrabold text-white leading-tight mb-2 tracking-tight">
            보안을 쉽게,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">신뢰를 빠르게</span>
          </h1>
          <p className="text-sm text-slate-300 mb-6">단 5단계로 회사의 보안 현황을 파악하세요.</p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
            <Link
              href="/auth/register"
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-sm transition-all duration-200 shadow-lg shadow-cyan-500/20"
            >
              무료 시작하기
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
            </Link>
            <Link
              href="/pricing-comparison"
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/10 text-slate-300 font-medium text-sm transition-all duration-200"
            >
              요금제 보기
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" /></svg>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-6">
            {flowSteps.map((step, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3 text-center">
                <div className="mb-2 flex justify-center">{icons[step.icon as keyof typeof icons]}</div>
                <p className="text-[10px] font-bold text-slate-300">{step.title}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3 mb-6">
            {values.map((v, i) => (
              <div key={i} className={`bg-gradient-to-br ${v.from} ${v.to} border border-white/[0.06] rounded-lg p-4 flex gap-3`}>
                <div className={`${v.iconColor} shrink-0 mt-0.5`}>{icons[v.icon as keyof typeof icons]}</div>
                <div>
                  <h3 className="text-sm font-bold text-white">{v.title}</h3>
                  <p className="text-[11px] text-slate-300">{v.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#060D1C] border border-white/[0.06] rounded-2xl overflow-hidden">
            <LoginPanel />
          </div>
        </div>
      </div>

      <Footer />
      <NoticePopup />
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import LoginPanel from './LoginPanel';
import NoticePopup from './components/NoticePopup';
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';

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
          <h2 className="text-xs font-bold text-slate-500 tracking-widest uppercase">📢 공지사항</h2>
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

      {/* Modal */}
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
    <footer className="bg-[#070B14] border-t border-[rgba(0,212,255,0.08)] py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="text-white font-bold text-lg">CERT SecurityAI Lab</span>
            </div>
            <p className="text-slate-500 text-sm mt-2">KISA 기반 AI 보안 자동 진단 플랫폼</p>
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
            <ul className="space-y-2 text-sm text-slate-300">
              <li>📧 support@certsecuaudit.ai</li>
              <li>
                <Link href="/contact" className="hover:text-cyan-400 transition-colors">
                  💬 고객센터 문의하기
                </Link>
              </li>
              <li>🕐 평일 09:00–18:00 (KST)</li>
              {isOpen && (
                <>
                  <li className="mt-2">
                    <div className="flex items-center space-x-2 p-2 text-sm hover:bg-white/[0.03] transition-colors rounded">
                      <a
                        href="https://certlab.gimjonghwan319.workers.dev/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-2 w-full text-slate-300 hover:text-cyan-400"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round"
                            d="M3 7h18m-9 4v6m6-4V7m6 4H9m6 0H3" />
                        </svg>
                        <span>CERT SecurityAI Lab 홈페이지</span>
                      </a>
                    </div>
                  </li>
                  <li className="mt-2">
                    <div className="flex items-center space-x-2 p-2 text-sm hover:bg-white/[0.03] transition-colors rounded">
                      <a
                        href="https://www.youtube.com/@zerotrust-AI-Lab"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-2 w-full text-slate-300 hover:text-cyan-400"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round"
                            d="M10 15l5-3-5-3v6z" />
                        </svg>
                        <span>유튜브 채널</span>
                      </a>
                    </div>
                  </li>
                </>
              )}
            </ul>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="mt-2 flex w-full items-center justify-between p-2 text-left text-sm font-medium text-slate-300 bg-transparent border-0 hover:text-cyan-400 transition-colors focus:outline-none"
            >
              <span>더보기 ▾</span>
              <svg className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Business Info */}
        <div className="border-t border-[rgba(255,255,255,0.05)] mt-8 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-slate-600 leading-relaxed">
            <div>
              <p><strong className="text-slate-500">상호명:</strong> CERT SecurityAI Lab</p>
              <p><strong className="text-slate-500">대표:</strong> 김종환</p>
              <p><strong className="text-slate-500">사업자등록번호:</strong> (준비중)</p>
            </div>
            <div>
              <p><strong className="text-slate-500">통신판매업신고:</strong> (준비중)</p>
              <p><strong className="text-slate-500">대표 이메일:</strong> support@certsecuaudit.ai</p>
              <p><strong className="text-slate-500">고객센터:</strong> 평일 09:00–18:00 (KST)</p>
            </div>
          </div>
        </div>
        <div className="border-t border-[rgba(255,255,255,0.05)] mt-6 pt-6 flex flex-col md:flex-row justify-between gap-2">
          <div>
            <p className="text-slate-600 text-xs">© 2026 CERT SecurityAI Lab. All rights reserved.</p>
            <p className="text-slate-600 text-xs mt-2 leading-relaxed">
              상호: CERT SecurityAI Lab | 대표: 김종환<br />
              사업자등록번호: 000-00-00000 | 통신판매업신고: 제2026-서울-00000호<br />
              주소: 서울특별시 | 이메일: support@certsecuaudit.ai
            </p>
          </div>
          <p className="text-slate-600 text-xs mt-2 md:mt-0 md:text-right">CERT SecurityAI Lab — KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼</p>
        </div>
      </div>
    </footer>
  );
}

/* ───────── 메인 페이지 ───────── */
export default function Home() {
  return (
    <div className="min-h-screen bg-[#050B16] flex flex-col">
      {/* ── 통합 Split-Screen 영역 ── */}
      <div className="flex flex-1">
        {/* ========== Left Panel: Brand + Features ========== */}
        <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col relative overflow-hidden">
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
                <span className="text-lg font-bold text-white tracking-tight">CERT SecurityAI Lab</span>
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
              <p className="text-base text-slate-300 max-w-lg leading-relaxed">
                자산 등록 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서
                <br />
                단 5단계로 회사의 보안 현황을 파악하세요.
              </p>
            </div>

            {/* 6-Step Flow */}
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
                      <div className="hidden xl:block absolute -right-2 top-1/2 -translate-y-1/2 text-slate-600 text-xs">→</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Core Values */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              {values.map((v, i) => (
                <div key={i} className={`bg-gradient-to-br ${v.from} ${v.to} border border-[rgba(0,212,255,0.1)] rounded-xl p-5`}>
                  <div className={`text-2xl ${v.iconColor} mb-3`}>{v.icon}</div>
                  <h3 className="text-sm font-bold text-white mb-1">{v.title}</h3>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{v.desc}</p>
                </div>
              ))}
            </div>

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
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px] font-semibold mb-4">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
            KISA ISMS-P 기반 AI 자동 진단
          </div>

          <h1 className="text-3xl font-extrabold text-white leading-tight mb-2">
            보안을 쉽게,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">신뢰를 빠르게</span>
          </h1>
          <p className="text-sm text-slate-300 mb-6">단 5단계로 회사의 보안 현황을 파악하세요.</p>

          <div className="grid grid-cols-3 gap-2 mb-6">
            {flowSteps.map((step, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3 text-center">
                <div className="text-xl mb-1">{step.icon}</div>
                <p className="text-[10px] font-bold text-slate-300">{step.title}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3 mb-6">
            {values.map((v, i) => (
              <div key={i} className={`bg-gradient-to-br ${v.from} ${v.to} border border-[rgba(0,212,255,0.1)] rounded-lg p-4 flex gap-3`}>
                <div className={`text-xl ${v.iconColor} shrink-0 mt-0.5`}>{v.icon}</div>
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

      {/* Footer */}
      <Footer />
      {/* Notice Popup */}
      <NoticePopup />
    </div>
  );
}

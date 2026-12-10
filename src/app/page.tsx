'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Search,
  Server,
  Shield,
  User,
} from 'lucide-react';
import Link from '@/lib/router-link';
import { useRouter } from '@/lib/router-navigation';
import { signIn, signOut, useSession } from '@/lib/auth-client';

interface Notice {
  id: string;
  title: string;
  createdAt: string;
  pinned?: boolean;
}

const SERVICE_ITEMS = [
  {
    title: '자산 관리',
    description: '서버·네트워크 자산 등록',
    href: '/assets',
    icon: Server,
    keywords: '자산 서버 네트워크 인벤토리',
  },
  {
    title: '취약점 진단',
    description: 'KISA 기반 보안 점검',
    href: '/scan',
    icon: Shield,
    keywords: '진단 취약점 스캔 점검 보안',
  },
  {
    title: 'ISMS-P Gap 분석',
    description: '통제 항목 이행 현황',
    href: '/gap',
    icon: ClipboardCheck,
    keywords: 'isms isms-p 인증 컴플라이언스 갭',
  },
  {
    title: '운영명세서',
    description: '증적·매뉴얼 관리',
    href: '/manual',
    icon: FileText,
    keywords: '운영 명세서 매뉴얼 증적 문서',
  },
  {
    title: '위험 분석',
    description: '잔여 위험 산출',
    href: '/risk-assessment',
    icon: BarChart3,
    keywords: '위험 리스크 분석 평가',
  },
  {
    title: '통합 보고서',
    description: '경영진 보고용 리포트',
    href: '/unified-report',
    icon: Activity,
    keywords: '보고서 리포트 통합 결과',
  },
  {
    title: '보안 교육',
    description: '영상·퀴즈·이수 관리',
    href: '/training',
    icon: GraduationCap,
    keywords: '교육 학습 훈련 아카데미',
  },
  {
    title: '요금제',
    description: '플랜 비교와 업그레이드',
    href: '/pricing-comparison',
    icon: CreditCard,
    keywords: '요금 가격 플랜 결제',
  },
];

const GUIDE_ITEMS = [
  {
    category: 'ISMS-P',
    title: '인증 준비, 어디서부터 시작해야 할까요?',
    description: '자산 식별부터 Gap 분석까지 4단계 로드맵',
    href: '/dashboard/ismsspec',
  },
  {
    category: '진단',
    title: '서버 취약점 점검 전 확인할 체크리스트',
    description: '계정·권한·로그·암호화 설정 한 번에 점검',
    href: '/scan',
  },
  {
    category: '증적',
    title: '감사에 통과하는 증적 정리 방법',
    description: '운영명세서 버전 관리와 비공개 저장 원칙',
    href: '/manual',
  },
  {
    category: '보고서',
    title: '경영진이 한 장으로 이해하는 보안 리포트',
    description: '위험도·비용·우선순위를 하나의 숫자로',
    href: '/unified-report',
  },
];

const QUICK_LINKS = [
  { label: '무료 회원가입', href: '/auth/register' },
  { label: '공지사항', href: '/notices' },
  { label: '요금제 비교', href: '/pricing-comparison' },
  { label: '도입 문의', href: '/contact' },
  { label: '이용약관', href: '/terms' },
  { label: '개인정보처리방침', href: '/privacy' },
];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' });
}

export default function Home() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;

  const [query, setQuery] = useState('');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticesFailed, setNoticesFailed] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/notices?limit=6')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: Notice[] | { notices?: Notice[] }) => {
        if (cancelled) return;
        setNotices(Array.isArray(data) ? data : data.notices ?? []);
      })
      .catch(() => {
        if (!cancelled) setNoticesFailed(true);
      })
      .finally(() => {
        if (!cancelled) setNoticesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    if (!normalizedQuery) return SERVICE_ITEMS;
    return SERVICE_ITEMS.filter((item) =>
      `${item.title} ${item.description} ${item.keywords}`.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const filteredNotices = useMemo(() => {
    if (!normalizedQuery) return notices;
    return notices.filter((notice) => notice.title.toLowerCase().includes(normalizedQuery));
  }, [normalizedQuery, notices]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loggingIn) return;
    setLoginError('');
    setLoggingIn(true);

    try {
      const result = await signIn('credentials', { redirect: false, email, password });
      if (result.ok) {
        router.push('/dashboard');
        return;
      }
      setLoginError('이메일 또는 비밀번호가 올바르지 않습니다.');
    } catch {
      setLoginError('로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/', redirect: false });
    router.push('/');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1a1a1a]">
      {/* Utility bar */}
      <div className="border-b border-[#e8e8e8] bg-white">
        <div className="mx-auto flex h-9 max-w-[1200px] items-center justify-between gap-4 px-4 text-[11px] text-[#666]">
          <div className="flex items-center gap-4">
            <Link href="/notices" className="transition-colors hover:text-[#10b981]">
              공지사항
            </Link>
            <Link href="/pricing-comparison" className="transition-colors hover:text-[#10b981]">
              요금제
            </Link>
            <Link href="/contact" className="transition-colors hover:text-[#10b981]">
              고객센터
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/notices" className="flex items-center gap-1 transition-colors hover:text-[#10b981]">
              <Bell className="h-3.5 w-3.5" aria-hidden />
              알림
            </Link>
            {user ? (
              <>
                <span className="max-w-[140px] truncate text-[#333]">{user.name || user.email}</span>
                <button type="button" onClick={handleLogout} className="transition-colors hover:text-[#10b981]">
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="transition-colors hover:text-[#10b981]">
                  로그인
                </Link>
                <Link href="/auth/register" className="transition-colors hover:text-[#10b981]">
                  회원가입
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="border-b border-[#e8e8e8] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-4 py-4 sm:flex-nowrap sm:gap-6">
          <Link href="/" className="flex shrink-0 items-baseline gap-1.5" aria-label="CERT SecurityAI Lab 홈">
            <span className="text-[26px] font-black leading-none tracking-[-0.06em] text-[#10b981]">CERT</span>
            <span className="hidden text-[11px] font-semibold tracking-[-0.01em] text-[#333] sm:inline">
              SecurityAI Lab
            </span>
          </Link>

          <form
            role="search"
            onSubmit={(event) => event.preventDefault()}
            className="relative order-3 w-full flex-1 sm:order-none sm:max-w-[620px]"
          >
            <label htmlFor="portal-search" className="sr-only">
              서비스 검색
            </label>
            <input
              id="portal-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="어떤 보안 업무를 찾으시나요? 예: 취약점 진단, ISMS-P"
              className="h-12 w-full rounded-lg border-2 border-[#10b981] bg-white pl-4 pr-14 text-[14px] text-[#1a1a1a] outline-none placeholder:text-[#a6a6a6]"
            />
            <button
              type="submit"
              aria-label="검색"
              className="absolute right-0 top-0 flex h-12 w-14 items-center justify-center rounded-r-md text-[#10b981] transition-colors hover:bg-[#10b981]/5"
            >
              <Search className="h-5 w-5" aria-hidden />
            </button>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {user ? (
              <Link
                href="/dashboard"
                className="hidden h-10 items-center gap-2 rounded-md bg-[#10b981] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#059669] sm:flex"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden />
                대시보드
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="hidden h-10 items-center gap-2 rounded-md border border-[#dcdcdc] px-4 text-[13px] font-semibold text-[#333] transition-colors hover:border-[#10b981] hover:text-[#10b981] sm:flex"
                >
                  <LogIn className="h-4 w-4" aria-hidden />
                  로그인
                </Link>
                <Link
                  href="/auth/register"
                  className="hidden h-10 items-center rounded-md bg-[#10b981] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#059669] sm:flex"
                >
                  무료 가입
                </Link>
              </>
            )}
          </div>
        </div>

        <nav
          aria-label="주요 메뉴"
          className="mx-auto flex max-w-[1200px] items-center gap-6 overflow-x-auto px-4 pb-3 text-[13px] font-medium text-[#333]"
        >
          {[
            ['보안 진단', '/scan'],
            ['ISMS-P', '/gap'],
            ['운영명세서', '/manual'],
            ['위험 분석', '/risk-assessment'],
            ['통합 보고서', '/unified-report'],
            ['보안 교육', '/training'],
            ['공지사항', '/notices'],
          ].map(([label, href]) => (
            <Link key={href} href={href} className="whitespace-nowrap transition-colors hover:text-[#10b981]">
              {label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Main */}
      <main className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {/* Services */}
          <section className="rounded-xl border border-[#e8e8e8] bg-white p-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="text-[17px] font-bold tracking-[-0.02em]">
                  주요 서비스
                  <span className="ml-1.5 text-[13px] font-semibold text-[#10b981]">CERT</span>
                </h1>
                <p className="mt-1 text-[12px] text-[#888]">
                  자산 등록부터 인증 대응까지, 필요한 업무를 바로 시작하세요.
                </p>
              </div>
              <span className="hidden shrink-0 items-center gap-1 text-[11px] text-[#999] sm:flex">
                <Lock className="h-3 w-3" aria-hidden />
                로그인 후 이용
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {filteredServices.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col gap-2 rounded-lg border border-[#f0f0f0] p-3 transition-all hover:border-[#10b981]/40 hover:bg-[#10b981]/[0.03]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#10b981]/10 text-[#10b981]">
                      <Icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <span className="text-[13px] font-semibold text-[#222] group-hover:text-[#059669]">
                      {item.title}
                    </span>
                    <span className="text-[11px] leading-4 text-[#999]">{item.description}</span>
                  </Link>
                );
              })}
            </div>

            {filteredServices.length === 0 && (
              <p className="mt-6 border-t border-dashed border-[#eee] pt-6 text-center text-[13px] text-[#888]">
                ‘{query}’에 해당하는 서비스가 없습니다.
              </p>
            )}
          </section>

          {/* Notices */}
          <section className="rounded-xl border border-[#e8e8e8] bg-white p-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#f0f0f0] pb-3">
              <h2 className="text-[15px] font-bold tracking-[-0.02em]">공지사항</h2>
              <Link
                href="/notices"
                className="flex items-center gap-0.5 text-[11px] text-[#888] transition-colors hover:text-[#10b981]"
              >
                전체보기 <ChevronRight className="h-3 w-3" aria-hidden />
              </Link>
            </div>

            {noticesLoading ? (
              <ul className="divide-y divide-[#f4f4f4]" aria-busy="true" aria-label="공지사항 로딩 중">
                {[0, 1, 2, 3].map((row) => (
                  <li key={row} className="flex items-center justify-between gap-4 py-3">
                    <span className="h-3 w-2/3 animate-pulse rounded bg-[#f0f0f0]" />
                    <span className="h-3 w-8 animate-pulse rounded bg-[#f0f0f0]" />
                  </li>
                ))}
              </ul>
            ) : noticesFailed ? (
              <p className="py-8 text-center text-[12px] text-[#999]">
                공지사항을 불러오지 못했습니다. 잠시 후 다시 확인해주세요.
              </p>
            ) : filteredNotices.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-[#999]">
                {normalizedQuery ? `‘${query}’ 검색 결과가 없습니다.` : '등록된 공지사항이 없습니다.'}
              </p>
            ) : (
              <ul className="divide-y divide-[#f4f4f4]">
                {filteredNotices.map((notice) => (
                  <li key={notice.id}>
                    <Link
                      href="/notices"
                      className="group flex items-center justify-between gap-4 py-3 text-[13px] text-[#333]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {notice.pinned && (
                          <span className="shrink-0 rounded bg-[#10b981]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                            고정
                          </span>
                        )}
                        <span className="truncate group-hover:underline">{notice.title}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-[#aaa]">{formatDate(notice.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Guides */}
          <section className="rounded-xl border border-[#e8e8e8] bg-white p-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#f0f0f0] pb-3">
              <h2 className="text-[15px] font-bold tracking-[-0.02em]">보안 가이드</h2>
              <span className="text-[11px] text-[#aaa]">CERT SecurityAI Lab</span>
            </div>
            <div className="grid gap-x-6 sm:grid-cols-2">
              {GUIDE_ITEMS.map((guide) => (
                <Link
                  key={guide.title}
                  href={guide.href}
                  className="group flex items-start justify-between gap-3 border-b border-[#f4f4f4] py-3 last:border-0 sm:[&:nth-last-child(-n+2)]:border-0"
                >
                  <span className="min-w-0">
                    <span className="text-[11px] font-semibold text-[#10b981]">{guide.category}</span>
                    <span className="mt-0.5 block truncate text-[13px] font-medium text-[#333] group-hover:underline">
                      {guide.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-[#999]">{guide.description}</span>
                  </span>
                  <ArrowRight
                    className="mt-2 h-3.5 w-3.5 shrink-0 text-[#ccc] transition-transform group-hover:translate-x-0.5 group-hover:text-[#10b981]"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right rail */}
        <aside className="space-y-5">
          {/* Login / user card */}
          <section className="rounded-xl border border-[#e8e8e8] bg-white p-5">
            {user ? (
              <div className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10b981]/10 text-[#10b981]">
                  <User className="h-6 w-6" aria-hidden />
                </span>
                <p className="mt-3 text-[14px] font-bold">{user.name || '회원'}님</p>
                <p className="mt-0.5 truncate text-[11px] text-[#999]">{user.email}</p>
                <span className="mt-2 inline-flex rounded-full bg-[#f4f4f4] px-2.5 py-0.5 text-[10px] font-semibold text-[#666]">
                  {user.plan ?? 'FREE'} 플랜
                </span>
                <Link
                  href="/dashboard"
                  className="mt-4 flex h-10 items-center justify-center gap-2 rounded-md bg-[#10b981] text-[13px] font-semibold text-white transition-colors hover:bg-[#059669]"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  대시보드로 이동
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#e5e5e5] text-[12px] text-[#777] transition-colors hover:border-[#ccc] hover:text-[#333]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden />
                  로그아웃
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold tracking-[-0.02em]">로그인</h2>
                  <span className="text-[11px] text-[#aaa]">CERT 계정</span>
                </div>
                <form onSubmit={handleLogin} className="mt-3 space-y-2">
                  <label htmlFor="portal-email" className="sr-only">
                    이메일
                  </label>
                  <input
                    id="portal-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="이메일"
                    autoComplete="email"
                    required
                    className="h-10 w-full rounded-md border border-[#ddd] px-3 text-[13px] outline-none transition-colors placeholder:text-[#aaa] focus:border-[#10b981]"
                  />
                  <label htmlFor="portal-password" className="sr-only">
                    비밀번호
                  </label>
                  <input
                    id="portal-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="비밀번호"
                    autoComplete="current-password"
                    required
                    className="h-10 w-full rounded-md border border-[#ddd] px-3 text-[13px] outline-none transition-colors placeholder:text-[#aaa] focus:border-[#10b981]"
                  />
                  {loginError && (
                    <p role="alert" className="break-keep text-[11px] leading-4 text-[#e5484d]">
                      {loginError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={loggingIn}
                    className="flex h-10 w-full items-center justify-center rounded-md bg-[#10b981] text-[13px] font-semibold text-white transition-colors hover:bg-[#059669] disabled:opacity-60"
                  >
                    {loggingIn ? '로그인 중…' : '로그인'}
                  </button>
                </form>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#888]">
                  <Link href="/auth/register" className="transition-colors hover:text-[#10b981]">
                    회원가입
                  </Link>
                  <Link href="/auth/reset-password" className="transition-colors hover:text-[#10b981]">
                    비밀번호 찾기
                  </Link>
                </div>
              </>
            )}
          </section>

          {/* Quick links */}
          <section className="rounded-xl border border-[#e8e8e8] bg-white p-5">
            <h2 className="text-[15px] font-bold tracking-[-0.02em]">바로가기</h2>
            <ul className="mt-2 divide-y divide-[#f4f4f4]">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group flex items-center justify-between py-2.5 text-[12px] text-[#555] transition-colors hover:text-[#10b981]"
                  >
                    {link.label}
                    <ChevronRight className="h-3.5 w-3.5 text-[#ccc] group-hover:text-[#10b981]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Support card */}
          <section className="rounded-xl border border-[#dff3e6] bg-[#f3fbf6] p-5">
            <div className="flex items-center gap-2 text-[#059669]">
              <Shield className="h-4 w-4" aria-hidden />
              <h2 className="text-[14px] font-bold">도입이 필요하신가요?</h2>
            </div>
            <p className="mt-2 break-keep text-[12px] leading-5 text-[#55705f]">
              자산 규모와 인증 일정에 맞춘 도입 상담을 제공합니다. 보안 담당자와 바로 연결해드립니다.
            </p>
            <Link
              href="/contact"
              className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#10b981]/30 bg-white text-[12px] font-semibold text-[#059669] transition-colors hover:bg-[#10b981] hover:text-white"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden />
              도입 문의하기
            </Link>
          </section>
        </aside>
      </main>

      {/* Footer */}
      <footer className="mt-4 border-t border-[#e8e8e8] bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#777]">
            <Link href="/notices" className="hover:text-[#333]">
              공지사항
            </Link>
            <Link href="/terms" className="hover:text-[#333]">
              이용약관
            </Link>
            <Link href="/privacy" className="font-semibold text-[#555] hover:text-[#333]">
              개인정보처리방침
            </Link>
            <Link href="/pricing-comparison" className="hover:text-[#333]">
              요금제
            </Link>
            <Link href="/contact" className="hover:text-[#333]">
              고객센터
            </Link>
          </div>
          <div className="mt-4 flex flex-col gap-2 text-[11px] leading-5 text-[#999] sm:flex-row sm:items-end sm:justify-between">
            <p>
              <span className="font-bold text-[#777]">CERT SecurityAI Lab</span>
              <span className="mx-1.5">·</span>
              KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼
              <br />
              대표 문의: contact@certsecurityai-lab.com
            </p>
            <p className="shrink-0">© 2026 CERT SecurityAI Lab. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

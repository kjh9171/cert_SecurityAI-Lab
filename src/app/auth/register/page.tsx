'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';

function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) return null;

  const getStrength = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strength = getStrength();
  const width = `${(strength / 5) * 100}%`;
  const color =
    strength <= 2 ? 'bg-red-500' :
    strength <= 3 ? 'bg-yellow-500' :
    'bg-emerald-500';
  const label =
    strength <= 2 ? '약함' :
    strength <= 3 ? '보통' :
    '강함';

  return (
    <div className="mt-2">
      <div className="bg-slate-700 h-1.5 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width }} />
      </div>
      <p className={`text-xs mt-1 ${color.replace('bg-', 'text-')}`}>{label}</p>
    </div>
  );
}

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !companyName.trim()) {
      setError('이름 또는 회사명을 입력해주세요.');
      return;
    }
    if (!agreeTerms) {
      setError('이용약관 및 개인정보처리방침에 동의해주세요.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, companyName, email, password }),
      });

      if (res.ok) {
        const signInResult = await signIn('credentials', {
          redirect: false,
          email,
          password,
        });
        if (signInResult?.ok) {
          router.push('/dashboard');
        } else {
          router.push('/auth/login?registered=true');
        }
      } else {
        const data = await res.json();
        setError(data.message || '회원가입에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0E1A] flex">
      {/* Left: Branding Panel (40%) */}
      <div className="hidden lg:flex lg:w-[40%] flex-col relative overflow-hidden bg-gradient-to-br from-[#0A1628] to-[#0F1E3D] border-r border-[rgba(0,212,255,0.1)]">
        <div className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[100px]" />

        <div className="relative z-10 flex flex-col justify-center px-12 h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center">
              <svg className="w-7 h-7 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <span
                className="text-white text-3xl font-bold tracking-tight"
                style={{ fontFamily: "'Rajdhani', sans-serif" }}
              >
                CERT SecurityAI Lab
              </span>
              <sup className="text-[10px] text-cyan-400 bg-cyan-400/20 px-1.5 rounded font-semibold ml-1">2.0</sup>
            </div>
          </div>

          {/* Feature list */}
          <div className="space-y-4">
            {[
              'KISA 기반 취약점 분석',
              'ISMS-P 80개 항목 자동 매핑',
              'AI 기반 즉시 보고서',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-slate-400 text-sm">
                <svg className="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {feature}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Form Panel (60%) */}
      <div className="flex-1 flex items-center justify-center px-8 py-12">
        <div className="flex flex-col w-full max-w-sm mx-auto">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white tracking-tight">CERT SecurityAI Lab</span>
          </Link>

          <h2 className="text-white text-2xl font-bold">무료 회원가입</h2>
          <p className="text-slate-400 text-sm mt-1 mb-6">지금 가입하고 보안을 무료로 점검하세요.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="이름"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
            />
            <Input
              label="회사명"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="(주)보안회사"
            />
            <Input
              label="업무용 이메일"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@company.com"
              required
            />
            <div>
              <Input
                label="비밀번호"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력"
                minLength={8}
                required
                autoComplete="new-password"
              />
              <PasswordStrengthBar password={password} />
            </div>

            {/* Free benefits box */}
            <div className="bg-cyan-500/5 border border-cyan-500/15 rounded-lg p-4">
              <p className="text-xs text-slate-400 space-y-1">
                <span className="flex items-center gap-1">✓ 자산 1개 무료 등록</span>
                <span className="flex items-center gap-1">✓ AI 보안 진단 1회 무료</span>
                <span className="flex items-center gap-1">✓ 신용카드 불필요</span>
              </p>
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20 flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            {/* Terms agreement */}
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-1 accent-cyan-500 w-4 h-4 rounded border-slate-600 bg-slate-800"
              />
              <span className="text-xs text-slate-400">
                이용약관 및 개인정보처리방침에 동의합니다.{' '}
                <Link href="/terms" className="text-cyan-400 hover:underline">이용약관</Link>
                {' '}및{' '}
                <Link href="/privacy" className="text-cyan-400 hover:underline">개인정보처리방침</Link>
              </span>
            </label>

            <Button type="submit" className="w-full h-12 text-base" isLoading={loading}>
              회원가입 완료
            </Button>
          </form>

          <p className="mt-6 text-sm text-slate-500 text-center">
            이미 계정이 있으신가요?{' '}
            <Link href="/auth/login" className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium">
              로그인
            </Link>
          </p>
        </div>
      </div>

      {/* Mobile: full screen form */}
      <div className="lg:hidden fixed inset-0 overflow-y-auto bg-[#0A0E1A]">
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="flex flex-col w-full max-w-sm mx-auto">
            {/* Logo */}
            <Link href="/" className="inline-flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="text-xl font-bold text-white tracking-tight">CERT SecurityAI Lab</span>
            </Link>

            <h2 className="text-white text-2xl font-bold">무료 회원가입</h2>
            <p className="text-slate-400 text-sm mt-1 mb-6">지금 가입하고 보안을 무료로 점검하세요.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="이름"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
              />
              <Input
                label="회사명"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="(주)보안회사"
              />
              <Input
                label="업무용 이메일"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@company.com"
                required
              />
              <div>
                <Input
                  label="비밀번호"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8자 이상 입력"
                  minLength={8}
                  required
                />
                <PasswordStrengthBar password={password} />
              </div>

              {/* Free benefits box */}
              <div className="bg-cyan-500/5 border border-cyan-500/15 rounded-lg p-4">
                <p className="text-xs text-slate-400 space-y-1">
                  <span className="flex items-center gap-1">✓ 자산 1개 무료 등록</span>
                  <span className="flex items-center gap-1">✓ AI 보안 진단 1회 무료</span>
                  <span className="flex items-center gap-1">✓ 신용카드 불필요</span>
                </p>
              </div>

              {error && (
                <div className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20 flex items-center gap-2">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </div>
              )}

              {/* Terms agreement */}
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-1 accent-cyan-500 w-4 h-4 rounded border-slate-600 bg-slate-800"
                />
                <span className="text-xs text-slate-400">
                  이용약관 및 개인정보처리방침에 동의합니다.{' '}
                  <Link href="/terms" className="text-cyan-400 hover:underline">이용약관</Link>
                  {' '}및{' '}
                  <Link href="/privacy" className="text-cyan-400 hover:underline">개인정보처리방침</Link>
                </span>
              </label>

              <Button type="submit" className="w-full h-12 text-base" isLoading={loading}>
                회원가입 완료
              </Button>
            </form>

            <p className="mt-6 text-sm text-slate-500 text-center">
              이미 계정이 있으신가요?{' '}
              <Link href="/auth/login" className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium">
                로그인
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';
import { useState } from 'react';
import { useRouter } from '@/lib/router-navigation';
import { signIn } from '@/lib/auth-client';
import { Button } from '@/components/ui/Button';
import Link from '@/lib/router-link';

const inputClass =
  'mt-2 w-full border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none';

const fieldLabelClass = 'text-[11px] font-medium tracking-[0.02em] text-[#A1A1AA]';

const googleButtonClass =
  'flex h-11 w-full items-center justify-center gap-3 border border-white/[0.18] bg-transparent text-[13px] text-[#EDEDEF] transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-white hover:bg-white/[0.04] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]';

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">{title}</p>
        <span aria-hidden className="h-px flex-1 bg-white/[0.08]" />
      </div>
      {children}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={fieldLabelClass}>{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[11px] text-[#7B7B7D]">{hint}</span> : null}
    </label>
  );
}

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
    strength <= 2 ? 'bg-red-400' :
    strength <= 3 ? 'bg-[#A1A1AA]' :
    'bg-emerald-400';
  const labelColor =
    strength <= 2 ? 'text-red-400' :
    strength <= 3 ? 'text-[#A1A1AA]' :
    'text-emerald-400';
  const label =
    strength <= 2 ? '약함' :
    strength <= 3 ? '보통' :
    '강함';

  return (
    <div className="mt-2">
      <div className="h-1 w-full overflow-hidden bg-white/[0.08]">
        <div className={`h-full transition-all duration-300 ${color}`} style={{ width }} />
      </div>
      <p className={`mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] ${labelColor}`}>{label}</p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !companyName.trim()) {
      setError('이름 또는 회사명을 입력해주세요.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError('올바른 이메일 주소를 입력해주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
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

      const data: { requiresEmailVerification?: boolean; message?: string } = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.requiresEmailVerification) {
          router.push(`/auth/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
        } else {
          router.push('/auth/login?registered=true');
        }
      } else {
        setError(data.message || '회원가입에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
    setLoading(false);
  };

  const renderForm = (passwordAutoComplete: boolean) => (
    <>
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
        CERT SecurityAI Lab
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">2.0</span>
      </Link>

      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(02) Create account</p>
      <h2 className="mt-4 text-[2rem] font-medium leading-none tracking-[-0.03em]">무료 회원가입</h2>
      <p className="mt-3 text-sm text-[#A1A1AA] break-keep">지금 가입하고 보안을 무료로 점검하세요.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <FormSection title="기본 정보">
          <Field label="이름">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
              className={inputClass}
            />
          </Field>
          <Field label="회사명">
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="(주)보안회사"
              className={inputClass}
            />
          </Field>
          <Field label="업무용 이메일" hint="회사 도메인 이메일을 권장합니다.">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@company.com"
              required
              className={inputClass}
            />
          </Field>
        </FormSection>

        <FormSection title="보안 설정">
          <div>
            <Field label="비밀번호">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력"
                minLength={8}
                required
                autoComplete={passwordAutoComplete ? 'new-password' : undefined}
                className={inputClass}
              />
            </Field>
            <PasswordStrengthBar password={password} />
          </div>
          <Field label="비밀번호 확인">
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="비밀번호 재입력"
              minLength={8}
              required
              autoComplete={passwordAutoComplete ? 'new-password' : undefined}
              className={inputClass}
            />
          </Field>

          <div className="border border-white/[0.08] px-3 py-2.5">
            <p className="text-[11px] leading-relaxed text-[#7B7B7D] break-keep">
              가입 후 이메일 인증이 필요한 경우, 인증 메일의 링크를 클릭해 계정을 활성화하세요.
            </p>
          </div>
        </FormSection>

        {/* Free benefits box */}
        <div className="border border-white/[0.08] p-4">
          <p className="space-y-1.5 text-xs text-[#A1A1AA]">
            <span className="flex items-center gap-1.5">✓ 자산 무제한 등록</span>
            <span className="flex items-center gap-1.5">✓ AI 보안 진단 무제한</span>
            <span className="flex items-center gap-1.5">✓ 신용카드 불필요</span>
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 border border-red-500/20 bg-red-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-red-400 break-keep"
          >
            <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* Terms agreement */}
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#EDEDEF]"
          />
          <span className="text-xs leading-relaxed text-[#A1A1AA] break-keep">
            이용약관 및 개인정보처리방침에 동의합니다.{' '}
            <Link href="/terms" className="text-[#EDEDEF] underline underline-offset-4 transition-colors duration-300 hover:text-[#A1A1AA]">
              이용약관
            </Link>
            {' '}및{' '}
            <Link href="/privacy" className="text-[#EDEDEF] underline underline-offset-4 transition-colors duration-300 hover:text-[#A1A1AA]">
              개인정보처리방침
            </Link>
          </span>
        </label>

        <Button type="submit" className="h-12 w-full text-[13px] tracking-[0.02em]" isLoading={loading}>
          회원가입 완료
        </Button>
      </form>

      {/* Divider */}
      <div className="my-8 flex items-center gap-4">
        <div className="h-px flex-1 bg-white/[0.08]" />
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">또는</span>
        <div className="h-px flex-1 bg-white/[0.08]" />
      </div>

      {/* Google OAuth Signup */}
      <button
        onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
        className={googleButtonClass}
        type="button"
      >
        <GoogleMark />
        Google로 가입하기
      </button>

      <p className="mt-6 text-sm text-[#A1A1AA]">
        이미 계정이 있으신가요?{' '}
        <Link
          href="/auth/login"
          className="font-medium text-[#EDEDEF] underline underline-offset-4 transition-colors duration-300 hover:text-[#A1A1AA]"
        >
          로그인
        </Link>
      </p>
    </>
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-[#EDEDEF] lg:grid lg:grid-cols-12">
      {/* Left: Editorial Panel */}
      <aside className="relative hidden border-r border-white/[0.08] lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12 xl:px-16">
        <div className="flex items-center justify-between gap-6">
          <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
            CERT SecurityAI Lab
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">v2.0</span>
        </div>

        <div className="break-keep py-16">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">Security operations</p>
          <h1 className="mt-6 max-w-[16ch] text-[3.25rem] font-medium leading-[0.95] tracking-[-0.03em] text-[#EDEDEF] xl:text-[4rem]">
            보안의 기준을 세우는 첫 단계.
          </h1>
          <p className="mt-6 max-w-[34ch] text-sm leading-relaxed text-[#A1A1AA]">
            자산을 등록하고 KISA 기반 진단과 ISMS-P 매핑을 한 곳에서 시작하세요.
          </p>

          <ul className="mt-12 border-t border-white/[0.08]">
            {[
              'KISA 기반 취약점 분석',
              'ISMS-P 80개 항목 자동 매핑',
              'AI 기반 즉시 보고서',
            ].map((feature, index) => (
              <li
                key={feature}
                className="flex items-baseline justify-between gap-6 border-b border-white/[0.08] py-4 text-sm text-[#A1A1AA]"
              >
                <span>{feature}</span>
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#7B7B7D]">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">
          © 2026 CERT SecurityAI Lab
        </p>
      </aside>

      {/* Right: Form Panel */}
      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:col-span-7 lg:min-h-0 lg:px-16 xl:px-24">
        <div className="w-full max-w-[440px]">{renderForm(true)}</div>
      </main>

      {/* Mobile: full screen form */}
      <div className="fixed inset-0 overflow-y-auto bg-[#09090B] lg:hidden">
        <div className="flex min-h-screen items-center justify-center px-6 py-10">
          <div className="w-full max-w-[440px]">{renderForm(false)}</div>
        </div>
      </div>
    </div>
  );
}

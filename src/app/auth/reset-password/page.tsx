'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import Link from '@/lib/router-link';

const inputClass =
  'mt-2 w-full border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none';

const fieldLabelClass = 'text-[11px] font-medium tracking-[0.02em] text-[#A1A1AA]';

export default function ForgotPassword() {
  const [step, setStep] = useState<'form' | 'done'>('form');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '비밀번호 재설정 문의',
          content: content || '비밀번호 재설정을 요청합니다.',
          name,
          email,
        }),
      });

      if (res.ok) {
        setStep('done');
      } else {
        const data = await res.json();
        setError(data.message || '문의 전송에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
    setLoading(false);
  };

  // ── 제출 완료 상태 ──
  if (step === 'done') {
    return (
      <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
        <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
          <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
            CERT SecurityAI Lab
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(03) Recover access</span>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-[420px] break-keep">
            {/* Success icon */}
            <div className="flex h-12 w-12 items-center justify-center border border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-400">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>

            <h2 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">문의가 접수되었습니다</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
              관리자가 확인 후 등록하신 이메일로 연락드립니다.
            </p>

            <div className="mt-8 border-t border-white/[0.08] pt-6">
              <Link href="/auth/login">
                <Button variant="ghost">← 로그인으로 돌아가기</Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── 문의 폼 ──
  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
      <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
        <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
          CERT SecurityAI Lab
        </Link>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(03) Recover access</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] break-keep">
          {/* Top icon */}
          <div className="flex h-12 w-12 items-center justify-center border border-white/[0.08] text-[#A1A1AA]">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          </div>

          <h2 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">비밀번호 재설정 문의</h2>

          {/* Info box */}
          <div className="mt-5 border-l border-white/[0.18] pl-4">
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              보안 정책상 이메일로 재설정 링크를 발송하지 않습니다.
              아래 양식을 작성하시면 관리자가 확인 후 텔레그램으로
              재설정 절차를 안내해드립니다.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block">
              <span className={fieldLabelClass}>가입한 이메일 주소</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@company.com"
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className={fieldLabelClass}>이름 또는 회사명</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동 / (주)보안회사"
                required
                className={inputClass}
              />
            </label>

            <div>
              <label htmlFor="reset-content" className={fieldLabelClass}>
                문의 내용 (선택)
              </label>
              <textarea
                id="reset-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="추가 문의사항이 있으시면 입력하세요."
                rows={3}
                className="mt-2 w-full resize-none border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-red-500/20 bg-red-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-red-400"
              >
                <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            <Button type="submit" className="h-12 w-full text-[13px] tracking-[0.02em]" isLoading={loading}>
              관리자에게 문의 보내기
            </Button>
          </form>

          {/* Bottom info */}
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">
            평일 09:00–18:00 내 처리 | 영업일 기준 24시간 내 답변
          </p>

          <div className="mt-4 border-t border-white/[0.08] pt-4">
            <Link
              href="/auth/login"
              className="text-[13px] text-[#A1A1AA] underline underline-offset-4 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-[#EDEDEF]"
            >
              ← 로그인으로 돌아가기
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

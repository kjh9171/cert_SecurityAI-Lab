'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';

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
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-2xl p-8 text-center">
          {/* Success icon */}
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 mx-auto flex items-center justify-center">
            <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>

          <h2 className="text-white text-xl font-bold mt-6">문의가 접수되었습니다</h2>
          <p className="text-slate-400 text-sm mt-2 leading-relaxed">
            관리자가 확인 후 등록하신 이메일로 연락드립니다.
          </p>

          <div className="mt-8">
            <Link href="/auth/login">
              <Button variant="ghost">← 로그인으로 돌아가기</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── 문의 폼 ──
  return (
    <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-2xl p-8">
        {/* Top icon */}
        <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/20 mx-auto flex items-center justify-center">
          <svg className="w-7 h-7 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>

        <h2 className="text-white text-xl font-bold text-center mt-4">비밀번호 재설정 문의</h2>

        {/* Info box */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mt-4">
          <p className="text-slate-300 text-sm leading-relaxed">
            보안 정책상 이메일로 재설정 링크를 발송하지 않습니다.
            아래 양식을 작성하시면 관리자가 확인 후 텔레그램으로
            재설정 절차를 안내해드립니다.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <Input
            label="가입한 이메일 주소"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@company.com"
            required
          />

          <Input
            label="이름 또는 회사명"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="홍길동 / (주)보안회사"
            required
          />

          <div>
            <label className="block text-sm text-slate-400 mb-1.5 font-medium">문의 내용 (선택)</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="추가 문의사항이 있으시면 입력하세요."
              rows={3}
              className="w-full bg-[#161E35] border border-[rgba(0,212,255,0.15)] focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 text-slate-200 placeholder:text-slate-600 rounded-lg px-4 py-2.5 text-sm resize-none transition-all"
            />
          </div>

          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20 flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          <Button type="submit" className="w-full h-12 text-base" isLoading={loading}>
            관리자에게 문의 보내기
          </Button>
        </form>

        {/* Bottom info */}
        <p className="text-slate-500 text-xs text-center mt-4">
          평일 09:00–18:00 내 처리 | 영업일 기준 24시간 내 답변
        </p>

        <div className="mt-6 text-center">
          <Link href="/auth/login" className="text-cyan-400 text-sm hover:text-cyan-300 transition-colors">
            ← 로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}

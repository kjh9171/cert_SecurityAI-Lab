'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Shield, Mail, Loader2, CheckCircle, MessageSquare } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('이메일을 입력해주세요.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '문의 요청에 실패했습니다.');
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError('문의 요청 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
        <div className="w-full max-w-md text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8">
            <div className="mb-4">
              <CheckCircle className="h-16 w-16 text-green-400 mx-auto" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">문의가 접수되었습니다</h1>
            <p className="text-slate-400 mb-4">
              관리자가 확인 후 비밀번호 초기화를 진행해 드립니다.<br />
              처리 결과는 등록된 이메일로 안내해 드립니다.
            </p>
            <Link href="/login" className="text-cyan-400 hover:text-cyan-300 font-medium">
              로그인 페이지로 →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Shield className="h-10 w-10 text-cyan-500" />
            <span className="text-2xl font-bold text-white">CERTLAB AI Inc.</span>
          </Link>
          <h1 className="mt-6 text-2xl font-bold text-white">비밀번호 찾기</h1>
          <p className="mt-2 text-slate-400">
            관리자에게 비밀번호 초기화를 요청합니다.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg bg-red-950/50 border border-red-900 p-4 text-sm text-red-400">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                이메일 <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-12 pr-4 py-3 text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div className="rounded-lg bg-slate-800/50 p-4 text-sm text-slate-400">
              <div className="flex items-start gap-2">
                <MessageSquare className="h-5 w-5 text-cyan-400 mt-0.5 shrink-0" />
                <span>
                  비밀번호 초기화를 요청하시면 관리자에게 문의가 전달됩니다.
                  관리자가 초기화 후 안내해 드릴 때까지 잠시만 기다려 주세요.
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  요청 중...
                </>
              ) : (
                '비밀번호 초기화 문의하기'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/login" className="text-sm text-cyan-400 hover:text-cyan-300">
              ← 로그인 페이지로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

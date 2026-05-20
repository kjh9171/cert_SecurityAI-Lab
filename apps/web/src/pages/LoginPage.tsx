import React, { useState } from 'react';

interface Props { onLogin: (email: string, password: string) => Promise<void>; onSignup: () => void; onRecovery: () => void; }

export default function LoginPage({ onLogin, onSignup, onRecovery }: Props) {
  const [email, setEmail] = useState('admin@certsecurity.co.kr');
  const [password, setPassword] = useState('admin1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(email, password);
    } catch (err: any) {
      setError(err.message || '로그인 실패');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    window.history.back();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
          </div>
          <h1 className="text-2xl font-bold text-white">CERT SecuAudit 2.0</h1>
          <p className="text-slate-400 text-sm mt-1">Enterprise Security Management Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-6 space-y-4">
          {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">이메일</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">비밀번호</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50">
            {loading ? '로그인 중...' : '로그인'}
          </button>

          <div className="flex justify-between text-xs">
            <button type="button" onClick={onSignup} className="text-blue-400 hover:text-blue-300">회원가입</button>
            <button type="button" onClick={onRecovery} className="text-slate-400 hover:text-slate-300">계정을 잊으셨나요?</button>
          </div>

          <div className="pt-2 text-xs text-slate-500 space-y-1">
            <p className="font-medium">테스트 계정:</p>
            <p>관리자: admin@certsecurity.co.kr / admin1234</p>
            <p>매니저: manager@certsecurity.co.kr / admin1234</p>
          </div>
        </form>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { auth } from '../services/api';

interface Props { onBack: () => void; onSuccess: () => void; }

export default function SignupPage({ onBack, onSuccess }: Props) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', organization_name: '', phone: '', reason: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError('');
    
    if (!form.name || !form.email || !form.password) {
      setError('필수 항목을 모두 입력해주세요.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (form.password.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    
    setLoading(true);
    try {
      await auth.signupRequest({ 
        name: form.name, 
        email: form.email, 
        password: form.password, 
        organization_name: form.organization_name, 
        phone: form.phone, 
        reason: form.reason 
      });
      setSuccess(true);
    } catch (err: any) { 
      setError(err.message || '가입 요청에 실패했습니다.'); 
    }
    finally { setLoading(false); }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
        <div className="w-full max-w-md p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500/30 flex items-center justify-center mx-auto mb-6">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">가입 요청 완료</h2>
          <p className="text-slate-400 text-sm mb-6">
            관리자 승인 후 계정이 활성화됩니다.<br/>
            승인 완료 시 등록한 이메일로 안내해드립니다.
          </p>
          <button onClick={onSuccess} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition text-sm">
            로그인으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-lg">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          뒤로
        </button>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white">회원가입</h1>
          <p className="text-slate-400 text-sm mt-2">관리자 승인 후 계정이 활성화됩니다</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">이름 *</label>
              <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
                className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">이메일 *</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
                className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">비밀번호 *</label>
              <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required
                className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">비밀번호 확인 *</label>
              <input type="password" value={form.confirmPassword} onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))} required
                className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">회사/조직명</label>
              <input type="text" value={form.organization_name} onChange={e => setForm(f => ({ ...f, organization_name: e.target.value }))}
                className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">연락처</label>
              <input type="text" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">가입 사유</label>
            <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={3}
              className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 outline-none text-sm resize-none" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onBack} className="flex-1 py-2.5 border border-slate-600 text-slate-300 font-medium rounded-lg hover:bg-slate-800 transition text-sm">
              취소
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 text-sm flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12a9 9 0 11-6.219-8.56"/>
                  </svg>
                  처리 중...
                </>
              ) : (
                '가입 요청'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
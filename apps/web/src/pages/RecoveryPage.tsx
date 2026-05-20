import React, { useState } from 'react';
import { auth } from '../services/api';

interface Props { onBack: () => void; onSuccess: () => void; }

export default function RecoveryPage({ onBack, onSuccess }: Props) {
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError(''); 
    setLoading(true);
    try {
      await auth.recoveryRequest(email, reason);
      setSuccess(true);
    } catch (err: any) { 
      setError(err.message || '복구 요청에 실패했습니다.'); 
    }
    finally { setLoading(false); }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
        <div className="w-full max-w-md p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-blue-500/20 border-2 border-blue-500/30 flex items-center justify-center mx-auto mb-6">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">복구 요청 완료</h2>
          <p className="text-slate-400 text-sm mb-6">
            관리자가 요청을 확인 후 처리할 예정입니다.<br/>
            빠른 시일 내에 답변드리겠습니다.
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
      <div className="w-full max-w-md">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          뒤로
        </button>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white">계정 복구 요청</h1>
          <p className="text-slate-400 text-sm mt-2">관리자에게 계정 복구를 요청합니다</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">가입 이메일 *</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">복구 사유</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={4}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none"
              placeholder="계정을 잃어버린 경위를 자세히 설명해주세요." />
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={onBack} className="flex-1 py-3 border border-slate-600 text-slate-300 font-medium rounded-lg hover:bg-slate-800 transition">
              취소
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12a9 9 0 11-6.219-8.56"/>
                  </svg>
                  요청 중...
                </>
              ) : (
                '복구 요청'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
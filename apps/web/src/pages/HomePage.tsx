import React, { useState } from 'react';
import { auth } from '../services/api';

interface Props {
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: () => void;
  onRecovery: () => void;
}

export default function HomePage({ onLogin, onSignup, onRecovery }: Props) {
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
      setError(err.message || '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 왼쪽: 서비스 소개 */}
      <div className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMyMTRFNjUiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjxwYXRoIGQ9Ik0zMCAxMEw1MCA1ME01MCAxMEwzMCA1MCIgc3Ryb2tlPSIjMjE0RTY1IiBzdHJva2Utd2lkdGg9IjEuNSIvPjwvZz48L2c+PC9zdmc+')] opacity-30"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">CERT SecuAudit</h1>
              <p className="text-slate-400 text-sm">Enterprise Security Management Platform</p>
            </div>
          </div>

          <h2 className="text-4xl font-bold text-white mb-6 leading-tight">
            AI 보안 취약점 진단<br/>
            <span className="text-blue-400">ISMS-P 자동화 플랫폼</span>
          </h2>
          
          <p className="text-slate-300 text-lg mb-10 max-w-lg leading-relaxed">
            KISA 보안 가이드 기반 AI 분석으로 서버 취약점을 자동 진단하고, 
            ISMS-P 갭 분석 및 운영명세서 관리를 한 번에!
          </p>

          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center mb-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
              </div>
              <h3 className="text-white font-bold text-sm">AI 기반 분석</h3>
              <p className="text-slate-400 text-xs mt-1">OpenRouter / Gemini AI로 자동 취약점 분석</p>
            </div>
            
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <h3 className="text-white font-bold text-sm">ISMS-P 검증</h3>
              <p className="text-slate-400 text-xs mt-1">인증 대비 갭 분석 및 운영명세서 관리</p>
            </div>
            
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition">
              <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center mb-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2">
                  <path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
              </div>
              <h3 className="text-white font-bold text-sm">전문 보고서</h3>
              <p className="text-slate-400 text-xs mt-1">취약점 및 컴플라이언스 보고서 자동 생성</p>
            </div>
            
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center mb-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2">
                  <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
              </div>
              <h3 className="text-white font-bold text-sm">기업 보안</h3>
              <p className="text-slate-400 text-xs mt-1">자산 등록부터 취약점 진단까지全程 관리</p>
            </div>
          </div>

          <div className="mt-12 flex items-center gap-6 text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              SSL/TLS 암호화
            </span>
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              AWS 보안
            </span>
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              24/7 모니터링
            </span>
          </div>
        </div>
      </div>

      {/* 오른쪽: 로그인 폼 */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* 모바일 로고 */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">CERT SecuAudit 2.0</h1>
              <p className="text-slate-400 text-xs">Enterprise Security Platform</p>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
            <h2 className="text-2xl font-bold text-white mb-2">로그인</h2>
            <p className="text-slate-400 text-sm mb-6">계정으로 접속하여 보안 진단을 시작하세요</p>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">이메일</label>
                <input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                  placeholder="name@company.com"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">비밀번호</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                  placeholder="••••••••"
                />
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 12a9 9 0 11-6.219-8.56"/>
                    </svg>
                    로그인 중...
                  </>
                ) : (
                  '로그인'
                )}
              </button>

              <div className="flex justify-between text-sm pt-2">
                <button 
                  type="button" 
                  onClick={onSignup}
                  className="text-blue-400 hover:text-blue-300 font-medium transition"
                >
                  회원가입
                </button>
                <button 
                  type="button" 
                  onClick={onRecovery}
                  className="text-slate-400 hover:text-slate-300 font-medium transition"
                >
                  비밀번호 찾기
                </button>
              </div>
            </form>

            <div className="mt-6 pt-6 border-t border-white/10">
              <p className="text-xs text-slate-500 text-center mb-3">테스트 계정</p>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="flex justify-between px-3 py-2 bg-slate-800/30 rounded-lg">
                  <span>관리자:</span>
                  <span className="text-slate-300">admin@certsecurity.co.kr</span>
                </div>
                <div className="flex justify-between px-3 py-2 bg-slate-800/30 rounded-lg">
                  <span>비밀번호:</span>
                  <span className="text-slate-300">admin1234</span>
                </div>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 mt-6">
            © 2026 CERT SecuAudit. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
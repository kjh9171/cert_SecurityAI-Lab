'use client';

import React, { useState } from 'react';

export default function MfaModal() {
  const [isVisible, setIsVisible] = useState(false);
  const [token, setToken] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleDownloadReport = () => {
    // MFA is required for report download regardless of role
    setIsVisible(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (token.length >= 6) {
      setStatus('인증 성공: 보안 리포트가 다운로드되었습니다.');
      setTimeout(() => {
        setIsVisible(false);
        setToken('');
        setStatus(null);
      }, 2000);
    } else {
      setStatus('인증 실패: 6자리 토큰을 입력해주세요.');
    }
  };

  return (
    <>
      <button 
        onClick={handleDownloadReport}
        className="border border-white/20 px-4 py-1.5 text-xs font-medium text-white/60 transition-colors duration-300 hover:border-white hover:text-white"
      >
        보안 리포트 다운로드 (MFA 필요)
      </button>

      {isVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md space-y-4 border border-white/[0.08] bg-[#111114] p-6">
            <div className="flex items-center space-x-3 text-white/50">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h3 className="text-base font-medium text-[#ededef]">보안 리포트 다운로드 인증</h3>
            </div>
            <p className="text-xs leading-relaxed text-white/35">
              보안 리포트 다운로드는 추가 인증이 필요합니다. 
              인증 앱에서 생성된 6 자리 일회용 코드를 입력해주세요.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input 
                type="text" 
                maxLength={6}
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="000000"
                className="w-full border border-white/15 bg-transparent px-3 py-2 text-center font-mono text-xl tracking-widest text-[#ededef] outline-none transition-colors duration-300 placeholder:text-white/20 focus:border-white/60"
                autoFocus
              />
              
              {status && (
                <div className={`border border-white/10 bg-white/[0.02] p-2 text-center text-xs font-medium ${status.includes('성공') ? 'text-emerald-400' : 'text-[#f87171]'}`}>
                  {status}
                </div>
              )}

              <div className="flex space-x-2">
                <button 
                  type="button"
                  onClick={() => {
                    setIsVisible(false);
                    setToken('');
                    setStatus(null);
                  }}
                  className="flex-1 border border-white/15 px-4 py-2 text-xs font-medium text-white/50 transition-colors duration-300 hover:border-white/40 hover:text-white"
                >
                  취소
                </button>
                <button 
                  type="submit"
                  className="flex-1 border border-[#ededef] bg-[#ededef] px-4 py-2 text-xs font-medium text-[#09090b] transition-colors duration-300 hover:bg-transparent hover:text-[#ededef]"
                >
                  인증 및 실행
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

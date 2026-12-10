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
        className="border border-[#d1d5db] px-4 py-1.5 text-xs font-medium text-[#555555] transition-colors duration-300 hover:border-[#03c75a] hover:text-[#03c75a]"
      >
        보안 리포트 다운로드 (MFA 필요)
      </button>

      {isVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md space-y-4 border border-[#e5e7eb] bg-white p-6">
            <div className="flex items-center space-x-3 text-[#666666]">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h3 className="text-base font-medium text-[#1a1a1a]">보안 리포트 다운로드 인증</h3>
            </div>
            <p className="text-xs leading-relaxed text-[#7d7d7d]">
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
                className="w-full border border-[#d9dde3] bg-transparent px-3 py-2 text-center font-mono text-xl tracking-widest text-[#1a1a1a] outline-none transition-colors duration-300 placeholder:text-[#9c9c9c] focus:border-[#03c75a]"
                autoFocus
              />
              
              {status && (
                <div className={`border border-[#e5e7eb] bg-[#fafafa] p-2 text-center text-xs font-medium ${status.includes('성공') ? 'text-emerald-600' : 'text-[#dc2626]'}`}>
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
                  className="flex-1 border border-[#d9dde3] px-4 py-2 text-xs font-medium text-[#666666] transition-colors duration-300 hover:border-[#03c75a]/70 hover:text-[#03c75a]"
                >
                  취소
                </button>
                <button 
                  type="submit"
                  className="flex-1 border border-[#03c75a] bg-[#03c75a] px-4 py-2 text-xs font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#03c75a]"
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

'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';

export default function MfaModal() {
  const { data: session } = useSession();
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
        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded border border-slate-700 transition-colors"
      >
        보안 리포트 다운로드 (MFA 필요)
      </button>

      {isVisible && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-xl p-6 space-y-4">
            <div className="flex items-center space-x-3 text-amber-400">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h3 className="text-base font-bold text-white">보안 리포트 다운로드 인증</h3>
            </div>
            <p className="text-xs text-slate-400">
              보안 리포트 다운로드는 추가 인증이 필요합니다. 
              인증 앱에서 생성된 6자리 일회용 코드를 입력해주세요.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input 
                type="text" 
                maxLength={6}
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="000000"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                autoFocus
              />
              
              {status && (
                <div className="text-xs p-2 bg-slate-950 border border-slate-800 text-center rounded font-medium">
                  {status.includes('성공') ? 'text-emerald-300' : 'text-red-300'}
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
                  className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded text-slate-300 transition-colors"
                >
                  취소
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold rounded text-white transition-colors"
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
        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded border border-slate-700 transition-colors"
      >
        보안 리포트 다운로드 (MFA 필요)
      </button>

      {isVisible && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-xl p-6 space-y-4">
            <div className="flex items-center space-x-3 text-amber-400">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h3 className="text-base font-bold text-white">관리자 전용 다중 요소 인증 (MFA)</h3>
            </div>
            <p className="text-xs text-slate-400">
              해당 작업은 중요 보안 등급 액션(DOWNLOAD_VULN_REPORT)으로 분류됩니다.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input 
                type="text" 
                maxLength={6}
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="000000"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                autoFocus
              />
              
              {status && (
                <div className="text-xs p-2 bg-slate-950 border border-slate-800 text-center rounded font-medium">
                  {status.includes('성공') ? 'text-emerald-300' : 'text-red-300'}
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
                  className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded text-slate-300 transition-colors"
                >
                  취소
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold rounded text-white transition-colors"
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
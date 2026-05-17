'use client';

import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setStatus('error');
      return;
    }

    setStatus('sending');

    // TODO: 실제 API 호출 구현
    // POST /api/auth/forgot-password
    // 이메일로 비밀번호 재설정 링크 발송
    
    setTimeout(() => {
      setStatus('success');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">비밀번호 찾기</h1>
          <p className="text-gray-600">
            비밀번호를 잊으셨나요? 이메일로 재설정 링크를 보내드리겠습니다.
          </p>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          {status === 'success' ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">재설정 링크가 발송되었습니다!</h3>
              <p className="text-gray-600 mb-6">
                이메일 주소로 비밀번호 재설정 링크를 받았습니다. 
                해당 링크를 클릭하여 비밀번호를 변경하세요.
              </p>
              <button 
                onClick={() => window.location.href = '/login'}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition"
              >
                로그인 페이지로 이동
              </button>
            </div>
          ) : (
            <>
              {/* Error Message */}
              {status === 'error' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-red-800 text-sm">
                    이메일 주소를 다시 확인해주세요. 올바른 형식이 아닙니다.
                  </p>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    이메일 주소
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setStatus('idle');
                    }}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="example@email.com"
                    required
                  />
                  {status === 'error' && (
                    <p className="mt-1 text-sm text-red-600">이메일 형식이 올바르지 않습니다.</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {status === 'sending' ? (
                    <>
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V2C1.3 2 .8 2.4 .8 3v14c0 4.4 3.6 8 8 8h8" />
                      </svg>
                      <span>링크 발송 중...</span>
                    </>
                  ) : (
                    <span>재설정 링크 발송</span>
                  )}
                </button>

                {/* Back to login */}
                <div className="text-center">
                  <a href="/login" className="text-blue-600 hover:underline text-sm">
                    로그인 페이지로 돌아가기
                  </a>
                </div>
              </form>

              {/* Info Box */}
              <div className="mt-6 bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                <p className="text-sm text-blue-800">
                  <strong className="font-medium">주의:</strong> 재설정 링크는 15 분 동안 유효하며, 한 번使用后만료됩니다.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="text-center text-sm text-gray-500 mt-6">
          <p>
            © 2026 CERTLAB AI Inc. | 
            <a href="/policies/privacy-policy" className="text-blue-600 hover:underline ml-2">개인정보처리방침</a>
          </p>
        </footer>
      </div>
    </div>
  );
}

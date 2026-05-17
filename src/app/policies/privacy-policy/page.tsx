'use client';

import { useEffect, useState } from 'react';

export default function PrivacyPolicyPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">개인정보처리방침</h1>
          <p className="text-sm text-gray-500">마지막 업데이트: 2026.05.17</p>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-6">
          {/* 1. 수집하는 개인정보의 항목 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              1. 수집하는 개인정보의 항목
            </h2>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">필수</span>
                <p className="text-gray-700">
                  <strong className="font-medium">이메일:</strong> 회원 가입 및 인증, 보안 알림 발송을 위해 수집됩니다.
                </p>
              </div>
              <div className="flex items-start space-x-3">
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">선택</span>
                <p className="text-gray-700">
                  <strong className="font-medium">이름:</strong> 고객 지원 및 보고서 발송 시 사용자에게 알리고서 수집됩니다.
                </p>
              </div>
              <div className="flex items-start space-x-3">
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">선택</span>
                <p className="text-gray-700">
                  <strong className="font-medium">회사명:</strong> 기업 고객일 경우, 조직 정보를 파악하기 위해 수집됩니다.
                </p>
              </div>
            </div>
          </section>

          {/* 2. 개인정보의 수집 및 이용 목적 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              2. 개인정보의 수집 및 이용 목적
            </h2>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span>
                  <strong>서비스 제공:</strong> Ailly(에일리) 보안 진단 서비스의 정상적인 운영을 위해
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span>
                  <strong>보안 진단:</strong> 서버 보안 분석 보고서 생성 및 결과 전달을 위해
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span>
                  <strong>고객 지원:</strong> 문의사항 처리 및 기술 지원을 위해
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span>
                  <strong>결제 처리:</strong> 유료 플랜 구독 시 결제 정보 처리를 위해 (PayPal)
                </span>
              </li>
            </ul>
          </section>

          {/* 3. 개인정보의 보유 및 이용 기간 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              3. 개인정보의 보유 및 이용 기간
            </h2>
            <div className="space-y-3 text-gray-700">
              <div>
                <p><strong className="font-medium">회원정보:</strong> 회원가입일로부터 3 년 (전자통신망법 기준)</p>
              </div>
              <div>
                <p><strong className="font-medium">보안 진단 결과:</strong> 진단일로부터 2 년 (보고서 법적 효력 보장)</p>
              </div>
              <div>
                <p><strong className="font-medium">결제정보:</strong> 결제 완료 후 5 년 (세법 준수 기준)</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">
                  ※ 다만, 관련 법령에 따라 더 오랫동안 보유하여야 하는 경우에는 해당 기간 동안 보관됩니다.
                </p>
              </div>
            </div>
          </section>

          {/* 4. 개인정보의 제3자 제공 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              4. 개인정보의 제3자 제공
            </h2>
            <p className="text-gray-700 mb-4">
              당사는 이용자의 개인정보를 외부에 제공하는 원칙적으로 하지 않습니다. 단, 다음 경우에는 제3자에게 제공할 수 있습니다:
            </p>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start space-x-2">
                <span className="text-blue-500 mt-1">🔹</span>
                <span>
                  <strong>결제 서비스 제공자:</strong> PayPal, 계좌이체 처리를 위한 금융기관에 결제 정보만 제공합니다.
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-500 mt-1">🔹</span>
                <span>
                  <strong>법적 요건:</strong> 법률에 따른 조사, 고발, 수사에 필요한 범위를 초과하지 않고, 관련 법령에 의거할 수 있는 경우.
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-500 mt-1">🔹</span>
                <span>
                  <strong>이용자 동의:</strong> 이용자에게 개인정보 제공 사실을 사전에 통지하고, 이용자의 동의를 받은 경우.
                </span>
              </li>
            </ul>
          </section>

          {/* 5. 개인정보 처리 위탁 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              5. 개인정보 처리 위탁
            </h2>
            <p className="text-gray-700 mb-3">
              당사는 서비스 제공에 필요한 최소한의 범위 내에서 개인정보를 제3자에게 위탁하지 않습니다. 다만, 다음 경우에는 위탁할 수 있습니다:
            </p>
            <div className="bg-gray-50 p-4 rounded-lg">
              <ul className="space-y-2 text-gray-700">
                <li>
                  <strong>AWS S3 (파일 저장):</strong> 증적자료 및 보고서 파일 저장 목적
                </li>
                <li>
                  <strong>PayPal (결제 처리):</strong> 결제 서비스 제공을 위한 정보 전달
                </li>
                <li>
                  <strong>OpenRouter (AI 분석):</strong> 보안 진단 결과 AI 분석을 위한 텍스트 처리
                </li>
              </ul>
            </div>
          </section>

          {/* 6. 개인정보 안전성 확보 조치 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              6. 개인정보 안전성 확보 조치
            </h2>
            <div className="space-y-3 text-gray-700">
              <p><strong>기술적 조치:</strong></p>
              <ul className="ml-6 list-disc space-y-1">
                <li>개인정보 처리 시스템의 보안 수준 향상 (SSL/TLS 암호화)</li>
                <li>접근 통제 및 로그 관리</li>
                <li>정기적인 보안 점검 및 취약점修补</li>
              </ul>
              <p className="mt-3"><strong>관리적 조치:</strong></p>
              <ul className="ml-6 list-disc space-y-1">
                <li>개인정보 처리방침 공개</li>
                <li>암호화 저장 및 전송</li>
                <li>정기적인 개인정보 보호 교육</li>
                <li>DPO (개인정보보호 책임자) 지정</li>
              </ul>
              <p className="mt-3"><strong>물리적 조치:</strong></p>
              <ul className="ml-6 list-disc space-y-1">
                <li>사무실 접근 통제</li>
                <li>서버 방화벽 설치 및 관리</li>
                <li>정기적인 시설 점검</li>
              </ul>
            </div>
          </section>

          {/* 7. 이용자에게 제공하는 권리 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              7. 이용자에게 제공하는 권리
            </h2>
            <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
              <p className="font-medium text-blue-900 mb-3">
                당사는 다음 개인정보 보호 권리를 부여합니다:
              </p>
              <ul className="space-y-2 text-blue-800">
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span><strong>열람요청:</strong> 개인정보 열람을 원하시면 고객센터 (support@certlab.ai) 로 연락해 주세요.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span><strong>정정요청:</strong> 개인정보에 오류가 있다고 생각하시면 정정을 요청하실 수 있습니다.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span><strong>삭제요청:</strong> 개인정보 삭제를 원하시면 언제든지 요청하실 수 있습니다.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span><strong>처리정지요청:</strong> 개인정보 처리를 정지하거나 제한할 수 있습니다.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">✓</span>
                  <span><strong>동의철회요청:</strong> 개인정보 처리에 대한 동의를 철회할 수 있습니다.</span>
                </li>
              </ul>
            </div>
          </section>

          {/* 8. 문의 방법 */}
          <section className="bg-gray-50 p-6 rounded-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              8. 개인정보 보호 관련 문의
            </h2>
            <div className="space-y-3 text-gray-700">
              <p>
                개인정보 처리와 관련하여 궁금한 점이나 권리를 행사하고 싶으시면, 
                아래 방법으로 연락 주시기 바랍니다:
              </p>
              <div className="bg-white border rounded-lg p-4 space-y-2">
                <div className="flex items-center space-x-3">
                  <span className="text-xl">📧</span>
                  <div>
                    <p className="font-medium">이메일 문의</p>
                    <code className="text-sm bg-gray-100 px-2 py-1 rounded">support@certlab.ai</code>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-xl">📱</span>
                  <div>
                    <p className="font-medium">책임자</p>
                    <p className="text-sm">김종환 대표님</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="text-center text-sm text-gray-500 pt-6 border-t">
            <p>
              © 2026 CERTLAB AI Inc. | 
              <a href="/policies/terms" className="text-blue-600 hover:underline ml-2">이용약관</a> | 
              <a href="/" className="text-blue-600 hover:underline ml-2">홈페이지</a>
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}

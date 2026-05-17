'use client';

import { useEffect, useState } from 'react';

export default function TermsPage() {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">이용약관</h1>
          <p className="text-sm text-gray-500">마지막 업데이트: 2026.05.17</p>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-6">
          {/* 1. 서비스 제공자 정보 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 1 조 (목적)
            </h2>
            <p className="text-gray-700 leading-relaxed">
              본 약관은 CERTLAB AI Inc.(이하 &ldquo;회사&rdquo;)이 제공하는 
              <strong>Ailly(에일리)</strong> 보안 진단 플랫폼 서비스 이용과 관련된 모든 사항을 규정함을 목적으로 합니다.
            </p>
          </section>

          {/* 2. 서비스 제공자 정보 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 2 조 (서비스 제공자)
            </h2>
            <div className="bg-gray-50 p-6 rounded-lg space-y-3">
              <p><strong className="font-medium">회사명:</strong> CERTLAB AI Inc.</p>
              <p><strong className="font-medium">사업자등록번호:</strong> (등록 시 추가)</p>
              <p><strong className="font-medium">대표자:</strong> 김종환</p>
              <p><strong className="font-medium">주소:</strong> (등록 시 추가)</p>
              <p><strong className="font-medium">연락처:</strong> support@certlab.ai</p>
            </div>
          </section>

          {/* 3. 서비스의 내용 및 이용 범위 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 3 조 (서비스 내용)
            </h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              당사는 다음과 같은 서비스를 제공합니다:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">🔍 Gap Analysis</h3>
                <p className="text-sm text-blue-800">
                  ISMS-P/ISO 27001 컴플라이언스 자동 진단 및 분석 보고서 생성
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <h3 className="font-semibold text-green-900 mb-2">🛡️ 서버 보안 진단</h3>
                <p className="text-sm text-green-800">
                  8 대 자산 유형 지원 (UNIX, Windows, Cloud 등) 취약점 분석
                </p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <h3 className="font-semibold text-purple-900 mb-2">🤖 AI 분석</h3>
                <p className="text-sm text-purple-800">
                  LLM 기반 취약점 원인 분석 및 개선 권고사항 제안
                </p>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg">
                <h3 className="font-semibold text-orange-900 mb-2">📊 대시보드</h3>
                <p className="text-sm text-orange-800">
                  진단 결과 시각화 및 KPI 모니터링 (Recharts)
                </p>
              </div>
            </div>
          </section>

          {/* 4. 이용계약의 체결 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 4 조 (이용계약의 체결)
            </h2>
            <div className="space-y-3 text-gray-700">
              <p>
                본 서비스에 대한 이용신청은 회원가입을 통해 이루어지며, 
                회원가입 시 입력한 정보가 정확한지 사용자의 책임하에 확인되어야 합니다.
              </p>
              <p>
                회원가입 신청이 완료되면 계약 성립으로 간주되며, 회사는 회원가입 정보를 바탕으로 
                사용자 인증정보를 생성하고 제공합니다.
              </p>
            </div>
          </section>

          {/* 5. 이용료 및 결제 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 5 조 (이용료 및 결제)
            </h2>
            <div className="space-y-3 text-gray-700">
              <p><strong className="font-medium">FREE 플랜:</strong> 기본 기능 무제한 사용</p>
              <p><strong className="font-medium">STANDARD 플랜 ($69/월):</strong> 진단 횟수 증가, 우선 지원</p>
              <p><strong className="font-medium">PREMIUM 플랜 ($499/월):</strong> 제로데이 스캔, AI 심층 분석 등 모든 기능</p>
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg mt-3">
                <p className="font-medium text-yellow-900">
                  결제는 PayPal 또는 계좌이체 (카카오뱅크) 로 가능합니다. 
                  결제 완료 시 자동 플랜 활성화됩니다.
                </p>
              </div>
            </div>
          </section>

          {/* 6. 계약 해지 및 정지 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 6 조 (계약 해지 및 정지)
            </h2>
            <div className="space-y-3 text-gray-700">
              <p>
                당사는 사용자의 명시적 요청이 없는 한 계약을 해지하지 않으며, 
                다음 경우에는 이용계약을 해지할 수 있습니다:
              </p>
              <ul className="ml-6 list-disc space-y-1">
                <li>이용약관을 위반하여 서비스를 악용하는 경우</li>
                <li>타인의 권리를 침해하거나 불법적인 용도로 사용하는 경우</li>
                <li>회사의 신뢰를 해치는 행위를 반복하는 경우</li>
              </ul>
              <p className="mt-3">
                사용자는 언제든지 계정을 삭제할 수 있으며, 
                계정 삭제 시 모든 데이터와 콘텐츠가 영구적으로 삭제됩니다.
              </p>
            </div>
          </section>

          {/* 7. 지적재산권 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 7 조 (지적재산권)
            </h2>
            <p className="text-gray-700 leading-relaxed">
              본 서비스에 포함된 모든 콘텐츠 (로고, 디자인, 코드, 문서 등) 는 
              CERTLAB AI Inc. 의 소유이며, 무단 복제 배포 수정 또는 상업적 이용은 금지됩니다.
            </p>
          </section>

          {/* 8. 면책 조항 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 8 조 (면책 조항)
            </h2>
            <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg">
              <p className="font-medium text-red-900 mb-2">
                당사는 다음 사유로 인한 손실에 대한 책임을 지지 않습니다:
              </p>
              <ul className="ml-6 list-disc space-y-1 text-red-800">
                <li>서비스 이용 과정에서 발생하는 직접적 간접적 손해</li>
                <li>사용자의 시스템에 설치된 악성코드나 바이러스로 인한 손실</li>
                <li>통신사 네트워크 문제 등으로 인한 서비스 중단</li>
                <li>사기 프로그램이나 해킹으로 인한 정보 유출</li>
              </ul>
            </div>
          </section>

          {/* 9. 금지 행위 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 9 조 (금지 행위)
            </h2>
            <p className="text-gray-700 leading-relaxed mb-3">
              당사는 다음 행위를 금지합니다:
            </p>
            <div className="bg-gray-50 p-6 rounded-lg space-y-2 text-gray-700">
              <ul className="space-y-2">
                <li className="flex items-start space-x-2">
                  <span className="text-red-500 mt-1">✗</span>
                  <span>본 서비스를 악의적으로 이용하는 행위</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-500 mt-1">✗</span>
                  <span>본 서비스와 유사한 서비스를 제공하는 행위 (경쟁방지)</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-500 mt-1">✗</span>
                  <span>본 서비스 콘텐츠를 무단으로 복제 배포 또는 판매하는 행위</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-500 mt-1">✗</span>
                  <span>악성코드 스팸 광고 등을 통해 본 서비스를 악용하는 행위</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-500 mt-1">✗</span>
                  <span>본 서비스에 대한 고의적인 공격 또는 방해행위</span>
                </li>
              </ul>
            </div>
          </section>

          {/* 10. 분쟁 해결 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 10 조 (분쟁 해결)
            </h2>
            <p className="text-gray-700 leading-relaxed">
              본 약관에 따른 권리 행사는 CERTLAB AI Inc. 소재지 관할 법원을-exclusive하게 
              합니다. 본 약관 일부의 무효 또는 취소는 나머지 약관의 효력을 해치지 않습니다.
            </p>
          </section>

          {/* 11. 기타 */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              제 11 조 (기타)
            </h2>
            <div className="space-y-3 text-gray-700">
              <p>
                본 약관의 해석 및 분쟁은 대한민국 법률에 따르며, 
                당사는 본 약관을 변경할 경우 사전에 공지합니다.
              </p>
              <p>
                본 약관은 서비스의 원활한 제공과 이용자의 권리 보호를 위해 작성되었으며, 
                이용자는 본 약관 내용을 숙지하고 서비스를 이용해야 합니다.
              </p>
            </div>
          </section>

          {/* 문의 방법 */}
          <section className="bg-gray-50 p-6 rounded-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              이용 약관 관련 문의
            </h2>
            <div className="space-y-3 text-gray-700">
              <p>
                이용약관과 관련하여 궁금한 점이나 의견이 있으시면, 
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
                    <p className="text-sm">김종환 대표님 | gimjonghwan319@gmail.com</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="text-center text-sm text-gray-500 pt-6 border-t">
            <p>
              © 2026 CERTLAB AI Inc. | 
              <a href="/policies/privacy-policy" className="text-blue-600 hover:underline ml-2">개인정보처리방침</a> | 
              <a href="/" className="text-blue-600 hover:underline ml-2">홈페이지</a>
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}

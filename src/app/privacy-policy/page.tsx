// ============================================================
// 개인정보 수집·이용·보유/저장·폐기 처리방침
// CERTLAB AI Inc. | SecuAudit AI Platform
// ============================================================
// 최종 수정일: 2026년 5월 14일
// 문의: privacy@certlab.ai

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-300">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold text-white mb-8">개인정보 처리방침</h1>

        <section className="space-y-8">
          {/* 1. 개요 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">1. 개요</h2>
            <p className="leading-relaxed">
              CERTLAB AI Inc.(이하 "회사")는 개인정보보호법, 정보통신망 이용촉진 및
              정보보호 등에 관한 법률 등 관련 법령을 준수하며, 이용자가 제공하시는
              개인정보의 수집·이용·보유/저장·폐기에 관한 절차와 기준을 다음과 같이
              명시합니다.
            </p>
          </div>

          {/* 2. 수집 항목 및 목적 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">2. 개인정보의 수집 항목 및 수집 목적</h2>
            <table className="w-full border-collapse border border-slate-700">
              <thead>
                <tr className="bg-slate-800">
                  <th className="border border-slate-600 p-3 text-left text-white">수집 항목</th>
                  <th className="border border-slate-600 p-3 text-left text-white">수집 목적</th>
                  <th className="border border-slate-600 p-3 text-left text-white">근거</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">이메일</td>
                  <td className="border border-slate-600 p-3">회원가입, 본인인증, 서비스 이용, 고지사항 전달</td>
                  <td className="border border-slate-600 p-3">서비스 이용 계약 이행</td>
                </tr>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">비밀번호 (해시)</td>
                  <td className="border border-slate-600 p-3">계정 인증 및 보안</td>
                  <td className="border border-slate-600 p-3">서비스 이용 계약 이행</td>
                </tr>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">이름</td>
                  <td className="border border-slate-600 p-3">계정 식별 및 관리</td>
                  <td className="border border-slate-600 p-3">서비스 이용 계약 이행</td>
                </tr>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">회사명 (선택)</td>
                  <td className="border border-slate-600 p-3">서비스 이용에 필요한 조직 정보</td>
                  <td className="border border-slate-600 p-3">서비스 이용 계약 이행 (동의 기반)</td>
                </tr>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">결제 정보</td>
                  <td className="border border-slate-600 p-3">플랜 결제 및 관리</td>
                  <td className="border border-slate-600 p-3">서비스 이용 계약 이행 / 계약 이행 필요</td>
                </tr>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">IP 주소, User-Agent</td>
                  <td className="border border-slate-600 p-3">시스템 로그, 보안 감사, 이상 탐지</td>
                  <td className="border border-slate-600 p-3">법적 의무 이행, 서비스 개선</td>
                </tr>
                <tr className="border border-slate-700">
                  <td className="border border-slate-600 p-3">진단 결과 파일</td>
                  <td className="border border-slate-600 p-3">서버 보안 진단 및 보고서 생성</td>
                  <td className="border border-slate-600 p-3">서비스 이용 계약 이행 (동의 기반)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 3. 이용 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">3. 개인정보의 이용</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>수집된 개인정보는 서비스 제공 및 계약 이행에만 이용됩니다.</li>
              <li>통계적 분석 목적으로 집약화·익명화하여 활용할 수 있습니다.</li>
              <li>개인정보를 제3자에게 제공하지 않으며, 법령에 의한 경우를 제외합니다.</li>
              <li>AI 분석 시 사용자 파일 내용은 OpenRouter API를 통해 분석되나, 개인정보(PW, API 키 등)는 사전 필터링하여 제거합니다.</li>
            </ul>
          </div>

          {/* 4. 보유/저장 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">4. 개인정보의 보유/저장 기간</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li><strong>회원 정보</strong>: 서비스 이용 기간 동안 보유, 탈퇴 시 즉시 파기</li>
              <li><strong>비밀번호</strong>: bcrypt 해시로 저장 (복호화 불가)</li>
              <li><strong>세션 토큰</strong>: 30일 만료</li>
              <li><strong>시스템 로그</strong>: 90일 보관 후 자동 삭제</li>
              <li><strong>비밀번호 재설정 토큰</strong>: 24시간 만료, 사용 후 즉시 삭제</li>
              <li><strong>이메일 인증 토큰</strong>: 24시간 만료, 사용 후 즉시 삭제</li>
              <li><strong>진단 보고서</strong>: 사용자 삭제 시 Cascade 삭제</li>
              <li><strong>결제 내역</strong>: 관련 법령에 따라 5년간 보관</li>
            </ul>
          </div>

          {/* 5. 폐기 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">5. 개인정보의 파기/삭제</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li><strong>회원 탈퇴</strong>: 사용자 요청 시 즉시 계정 및 관련 데이터 전량 삭제 (Cascade)</li>
              <li><strong>로그 자동 삭제</strong>: 시스템 로그는 90일 주기로 자동 삭제 (Cron Job)</li>
              <li><strong>파기 방법</strong>: DB DELETE + Prisma Cascade, 물리적 복구 불가하도록 처리</li>
            </ul>
          </div>

          {/* 6. 제3자 제공 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">6. 개인정보의 제3자 제공</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>개인정보를 제3자에게 제공하지 않습니다.</li>
              <li>단, 다음 경우에는 예외적으로 제공할 수 있습니다:
                <ul className="list-disc pl-4 mt-1">
                  <li>법령에 의거한 국가기관 요청</li>
                  <li>이용자 본인의 명확한 동의가 있는 경우</li>
                </ul>
              </li>
              <li>AI 분석 서비스 이용 시 파일 내용이 LLM API(OpenRouter)로 전송되며, 사전에 민감정보(PW, API키, 개인정보)를 필터링합니다.</li>
              <li>결제 처리를 위해 PayPal 및 카카오뱅크에 최소한의 결제 정보가 전달됩니다.</li>
            </ul>
          </div>

          {/* 7. 데이터 주체 권리 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">7. 데이터 주체의 권리와 행사방법</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li><strong>개인정보 열람</strong>: 본인 정보를 요청할 수 있습니다.</li>
              <li><strong>개인정보 정정</strong>: 부정확한 정보를 수정 요청할 수 있습니다.</li>
              <li><strong>개인정보 삭제</strong>: 회원 탈퇴를 통해 데이터 전량 삭제를 요청할 수 있습니다.</li>
              <li><strong>처리 정지</strong>: 개인정보 처리의 정지를 요청할 수 있습니다.</li>
              <li>의견 제출: <a href="mailto:privacy@certlab.ai" className="text-cyan-400 hover:underline">privacy@certlab.ai</a></li>
              <li>API를 통한 자동 요청: <code className="bg-slate-800 px-2 py-1 rounded">POST /api/privacy/request</code></li>
            </ul>
          </div>

          {/* 8. 쿠키 정책 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">8. 쿠키 정책</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>회원 인증을 위한 세션 쿠키 사용 (httpOnly, SameSite=Lax, Secure)</li>
              <li>쿠키 이름: <code className="bg-slate-800 px-2 py-1 rounded">__Secure-next-auth.session-token</code></li>
              <li>유효 기간: 30일</li>
              <li>브라우저 설정에서 쿠키를 비활성화할 수 있으나, 서비스 이용에 제한이 있을 수 있습니다.</li>
            </ul>
          </div>

          {/* 9. 담당자 */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">9. 개인정보 보호 담당자</h2>
            <ul className="space-y-1 list-disc pl-6">
              <li>담당자: 코서트(Kocert) - 개인정보 보호 책임자 (CPO)</li>
              <li>연락처: <a href="mailto:privacy@certlab.ai" className="text-cyan-400 hover:underline">privacy@certlab.ai</a></li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
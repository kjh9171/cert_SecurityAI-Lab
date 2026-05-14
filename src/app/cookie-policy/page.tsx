// ============================================================
// 쿠키 정책 페이지
// CERTLAB AI Inc. | SecuAudit AI Platform
// ============================================================

export default function CookiePolicyPage() {
  const cookies = [
    { name: '__Secure-next-auth.session-token', purpose: '사용자 인증 세션 관리', type: '필수', duration: '30일' },
    { name: '__Host-next-auth.csrf-token', purpose: 'CSRF 공격 방지', type: '필수', duration: '세션' },
    { name: 'verification_token', purpose: '이메일 인증 확인', type: '필수', duration: '24시간' },
    { name: 'password_reset_token', purpose: '비밀번호 재설정 인증', type: '필수', duration: '24시간' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold text-white mb-8">쿠키 정책</h1>

        <section className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">개요</h2>
            <p className="leading-relaxed">
              당사는 사용자에게 최적의 서비스를 제공하기 위해 쿠키를 사용합니다.
              쿠키는 웹사이트를 이용할 때 사용자의 기기(컴퓨터, 태블릿, 스마트폰 등)에
              저장되는 작은 텍스트 파일입니다.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">사용하는 쿠키</h2>
            <table className="w-full border-collapse border border-slate-700">
              <thead>
                <tr className="bg-slate-800">
                  <th className="border border-slate-600 p-3 text-left text-white">쿠키명</th>
                  <th className="border border-slate-600 p-3 text-left text-white">목적</th>
                  <th className="border border-slate-600 p-3 text-left text-white">유형</th>
                  <th className="border border-slate-600 p-3 text-left text-white">보관기간</th>
                </tr>
              </thead>
              <tbody>
                {cookies.map((cookie, i) => (
                  <tr key={i} className="border border-slate-700">
                    <td className="border border-slate-600 p-3 font-mono text-sm">{cookie.name}</td>
                    <td className="border border-slate-600 p-3">{cookie.purpose}</td>
                    <td className="border border-slate-600 p-3">{cookie.type}</td>
                    <td className="border border-slate-600 p-3">{cookie.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">쿠키 설정 변경</h2>
            <p className="leading-relaxed">
              대부분의 웹 브라우저에서 쿠키 저장을 거부하거나 저장된 쿠키를 삭제할 수 있습니다.
              단, 쿠키 설정을 변경하시면 서비스 이용에 일부 제한이 발생할 수 있습니다.
            </p>
            <ul className="space-y-1 list-disc pl-6 mt-3 text-sm">
              <li>Chrome: 설정 → 개인정보 및 보안 → 쿠키 및 기타 사이트 데이터</li>
              <li>Firefox: 설정 → 개인정보 보호 및 보안 → 쿠키 및 사이트 데이터</li>
              <li>Safari: 환경설정 → 개인정보 보호 → 쿠키 및 웹사이트 데이터</li>
              <li>Edge: 설정 → 쿠키 및 사이트 권한 → 쿠키 및 사이트 데이터 관리</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
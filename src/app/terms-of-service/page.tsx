export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-300">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold text-white mb-8">이용약관</h1>

        <section className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제1조 (목적)</h2>
            <p className="leading-relaxed">
              본 약관은 CERTLAB AI Inc.(이하 "회사")가 제공하는 SecuAudit AI Platform(이하 "서비스")의
              이용 조건 및 절차, 회사와 이용자 간의 권리·의무 및 책임 사항을 규정함을 목적으로 합니다.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제2조 (용어의 정의)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li><strong>"서비스"</strong>라 함은 회사가 제공하는 서버 보안 진단, AI 분석, ISMS-P/ISO 27001 컴플라이언스 매핑, 보고서 생성 등을 말합니다.</li>
              <li><strong>"이용자"</strong>라 함은 본 약관에 동의하고 회사가 제공하는 서비스를 이용하는 자를 말합니다.</li>
              <li><strong>"회원"</strong>이라 함은 회사에 개인정보를 제공하고 회원가입을 완료한 자를 말합니다.</li>
              <li><strong>"플랜"</strong>이라 함은 서비스 이용 범위에 따라 구분된 FREE, STANDARD, PREMIUM 등 요금제를 말합니다.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제3조 (약관의 명시 및 개정)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>회사는 본 약관을 서비스 초기 화면에 게시하여 이용자가 확인할 수 있도록 합니다.</li>
              <li>회사는 관련 법령을 위반하지 않는 범위에서 본 약관을 개정할 수 있습니다.</li>
              <li>약관 개정 시 회사는 적용일자 및 개정 사유를 명시하여 서비스 공지사항에 7일 전 공지합니다.</li>
              <li>이용자가 개정 약관에 동의하지 않을 경우 서비스 이용을 중단하고 탈퇴할 수 있습니다.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제4조 (회원가입 및 계정 관리)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>회원가입은 이용자가 본 약관에 동의하고 회사가 정한 가입 양식을 작성하여 완료됩니다.</li>
              <li>회원은 하나의 계정만 생성할 수 있으며, 타인 명의 도용 시 책임은 회원 본인에게 있습니다.</li>
              <li>회원은 계정 정보(비밀번호 등)를 안전하게 관리할 의무가 있습니다.</li>
              <li>회사는 회원이 다음 각 호에 해당하는 경우 회원 자격을 제한 또는 상실시킬 수 있습니다:
                <ul className="list-disc pl-4 mt-1">
                  <li>타인의 정보를 도용한 경우</li>
                  <li>서비스를 이용하여 법령 또는 공공질서에 위반하는 행위를 한 경우</li>
                  <li>서비스의 안정적 운영을 방해하는 행위를 한 경우</li>
                </ul>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제5조 (서비스의 제공 및 변경)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>회사는 보안 서버 진단, AI 분석 보고서, ISMS-P/ISO 27001 컴플라이언스 매핑, PDF 보고서 생성 등의 서비스를 제공합니다.</li>
              <li>서비스는 플랜에 따라 제공 범위가 상이하며, 상세 내용은 요금제 페이지에 명시됩니다.</li>
              <li>회사는 서비스 품질 향상을 위해 서비스 내용을 변경할 수 있으며, 중요한 변경 시 사전 공지합니다.</li>
              <li>회사는 시스템 점검, 유지보수 등을 위해 서비스를 일시 중단할 수 있습니다.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제6조 (서비스 이용 제한)</h2>
            <p className="leading-relaxed">
              회사는 다음 각 호에 해당하는 경우 서비스 이용을 제한할 수 있습니다:
            </p>
            <ul className="space-y-2 list-disc pl-6 mt-2">
              <li>서비스 유지보수, 시스템 교체 등 기술적 필요가 있는 경우</li>
              <li>천재지변, 전쟁, 테러 등 불가항력적 사유가 발생한 경우</li>
              <li>이용자가 본 약관을 위반하거나 불법 행위를 한 경우</li>
              <li>결제 미납 등 플랜 이용 조건을 충족하지 못한 경우</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제7조 (결제 및 환불)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>유료 플랜 결제는 PayPal 또는 계좌이체를 통해 이루어집니다.</li>
              <li>결제 금액은 선택한 플랜에 따라 상이하며, 결제 시점의 환율이 적용될 수 있습니다.</li>
              <li>서비스 특성상 결제 완료 후 사용한 내역에 대해서는 환불이 제한될 수 있습니다.</li>
              <li>회사의 귀책 사유로 서비스를 제공할 수 없는 경우 전액 환불합니다.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제8조 (개인정보 보호)</h2>
            <p className="leading-relaxed">
              회사는 이용자의 개인정보를 보호하기 위해 노력하며, 개인정보의 수집 및 이용에 관한 사항은
              별도의 개인정보처리방침에 따릅니다. 자세한 내용은 서비스 내
              <a href="/privacy-policy" className="text-cyan-400 hover:underline"> 개인정보처리방침</a>을 참고해주시기 바랍니다.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제9조 (면책 조항)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>회사는 서비스 결과의 정확성이나 완전성을 보증하지 않으며, 결과 활용에 따른 책임은 이용자 본인에게 있습니다.</li>
              <li>회사는 천재지변, 통신 장애 등 불가항력적 사유로 인한 서비스 중단에 대해 책임을 지지 않습니다.</li>
              <li>회사는 이용자가 서비스에서 제공하는 정보를 신뢰하여 발생한 손해에 대해 책임을 지지 않습니다.</li>
              <li>회사는 이용자 간 또는 이용자와 제3자 간의 분쟁에 개입하지 않습니다.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white mb-3">제10조 (준거법 및 관할)</h2>
            <ul className="space-y-2 list-disc pl-6">
              <li>본 약관은 대한민국 법률에 따라 규율되고 해석됩니다.</li>
              <li>서비스 이용과 관련하여 회사와 이용자 간에 발생한 분쟁에 대하여는 서울중앙지방법원을 제1심 전속 관할 법원으로 합니다.</li>
            </ul>
          </div>

          <div className="pt-6 border-t border-slate-800">
            <p className="text-sm text-slate-500">
              <strong>공고일자:</strong> 2026년 5월 14일<br />
              <strong>시행일자:</strong> 2026년 5월 14일
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

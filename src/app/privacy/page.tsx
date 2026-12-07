import { Navbar } from '@/components/layout/Navbar';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '개인정보처리방침',
  description: 'CERT SecurityAI Lab 개인정보처리방침 — ISMS-P 기반 AI 보안 진단 플랫폼 개인정보 수집, 이용, 보호 정책',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function Privacy() {
  return (
    <div className="min-h-screen bg-[#09090B] text-[#ededef]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 break-keep sm:px-6 lg:px-8">
        <header className="mb-10 border-b border-white/[0.08] pb-6">
          <h1 className="text-2xl font-medium tracking-[-0.03em]">개인정보처리방침</h1>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.08em] text-white/30">최종 개정일: 2026년 5월 21일</p>
        </header>

        <div className="space-y-8 text-sm leading-relaxed text-white/55">
          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제1조 (목적)</h2>
            <p>CERT SecurityAI Lab(이하 &quot;회사&quot;)는 이용자의 개인정보를 중요시하며, &quot;정보통신망 이용촉진 및 정보보호 등에 관한 법률&quot;, &quot;개인정보보호법&quot; 등 관련 법규를 준수하여 이용자의 개인정보를 보호하고, 이와 관련한 고충을 신속하고 원활하게 처리할 수 있도록 하기 위하여 본 개인정보처리방침을 수립합니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제2조 (수집하는 개인정보 항목)</h2>
            <p>① 회사는 회원가입, 서비스 이용 과정에서 다음과 같은 개인정보를 수집합니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li><strong className="font-medium text-white/70">필수항목:</strong> 이름(또는 회사명), 이메일 주소, 비밀번호</li>
              <li><strong className="font-medium text-white/70">선택항목:</strong> 회사명, 전화번호</li>
              <li><strong className="font-medium text-white/70">자동수집항목:</strong> IP 주소, 쿠키, 방문 일시, 서비스 이용 기록</li>
            </ul>
            <p className="mt-2">② 서비스 이용 과정에서 진단 결과 파일, 문의 내용, Gap 분석 결과 등이 수집될 수 있습니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제3조 (개인정보의 수집 및 이용 목적)</h2>
            <p>회사는 수집한 개인정보를 다음의 목적을 위해 이용합니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>회원가입 의사의 확인, 회원제 서비스 제공</li>
              <li>보안 진단 서비스 제공 및 분석 결과 제공</li>
              <li>요금제별 서비스 제공 및 결제 관리</li>
              <li>문의사항 답변 및 고객 상담</li>
              <li>서비스 개선 및 신규 서비스 개발</li>
              <li>법령 및 약관에 따른 의무 이행</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제4조 (개인정보의 보유 및 이용 기간)</h2>
            <p>① 회사는 개인정보 수집 및 이용 목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다.</p>
            <p>② 회원 탈퇴 시 또는 이용 목적 달성 후에도 관련 법령에 따라 다음과 같이 정보를 보관합니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>계약 또는 청약철회 등에 관한 기록: 5년</li>
              <li>대금 결제 및 재화 등의 공급에 관한 기록: 5년</li>
              <li>소비자의 불만 또는 분쟁 처리에 관한 기록: 3년</li>
              <li>로그인 기록: 3개월 (통신비밀보호법)</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제5조 (개인정보의 제3자 제공)</h2>
            <p>① 회사는 이용자의 개인정보를 원칙적으로 외부에 제공하지 않습니다.</p>
            <p>② 다만, 이용자의 동의가 있거나 법령에 의한 경우에는 예외로 합니다.</p>
            <p>③ 결제 서비스 제공을 위해 PayPal과 필요한 최소한의 정보를 공유할 수 있습니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제6조 (개인정보의 파기)</h2>
            <p>① 회사는 개인정보 보유 기간의 경과, 처리 목적 달성 등 개인정보가 불필요하게 되었을 때에는 지체 없이 해당 개인정보를 파기합니다.</p>
            <p>② 전자적 파일 형태로 저장된 개인정보는 기록을 재생할 수 없는 기술적 방법을 사용하여 삭제합니다.</p>
            <p>③ 종이 문서에 출력된 개인정보는 분쇄기로 분쇄하거나 소각하여 파기합니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제7조 (이용자의 권리 및 행사 방법)</h2>
            <p>① 이용자는 언제든지 자신의 개인정보를 조회, 수정할 수 있으며, 회원 탈퇴를 통해 개인정보 삭제를 요청할 수 있습니다.</p>
            <p>② 개인정보 조회/수정은 서비스 내 &quot;계정 설정&quot;에서 가능하며, 탈퇴는 &quot;회원 탈퇴&quot; 버튼을 통해 진행할 수 있습니다.</p>
            <p>③ 이용자가 개인정보의 오류에 대한 정정을 요청한 경우, 회사는 정정을 완료할 때까지 해당 개인정보를 이용 또는 제공하지 않습니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제8조 (개인정보의 안전성 확보 조치)</h2>
            <p>회사는 이용자의 개인정보 보호를 위해 다음과 같은 조치를 취하고 있습니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>개인정보의 암호화 저장 및 전송</li>
              <li>해킹 등에 대비한 보안 프로그램 설치 및 주기적 업데이트</li>
              <li>개인정보 접근 권한의 최소화 및 접근 통제</li>
              <li>개인정보 처리 직원의 최소화 및 교육</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제9조 (개인정보 보호책임자)</h2>
            <p>회사는 이용자의 개인정보를 보호하고 개인정보와 관련한 불만을 처리하기 위하여 개인정보 보호책임자를 지정하고 있습니다.</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li><strong className="font-medium text-white/70">담당자:</strong> 고객센터</li>
              <li><strong className="font-medium text-white/70">이메일:</strong> gimjonghwan319@gmail.com</li>
              <li>이용자는 회사의 서비스를 이용하며 발생하는 모든 개인정보 보호 관련 문의를 통해 권익 구제를 받을 수 있습니다.</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제10조 (권익침해에 대한 구제방법)</h2>
            <p>이용자는 개인정보 침해로 인한 구제를 받기 위하여 개인정보분쟁조정위원회, 한국인터넷진흥원 개인정보침해신고센터 등에 분쟁해결이나 상담 등을 신청할 수 있습니다.</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>개인정보분쟁조정위원회: (국번없이) 1833-6972 (www.kopico.go.kr)</li>
              <li>개인정보침해신고센터: (국번없이) 118 (privacy.kisa.or.kr)</li>
              <li>대검찰청: (국번없이) 1301 (www.spo.go.kr)</li>
              <li>경찰청: (국번없이) 182 (ecrm.cyber.go.kr)</li>
            </ul>
          </section>
        </div>

        <div className="mt-10 border-t border-white/[0.08] pt-6">
          <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/45 underline underline-offset-4 transition-colors duration-300 hover:text-white">
            ← 홈으로 돌아가기
          </Link>
        </div>
      </main>
    </div>
  );
}

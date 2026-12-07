import { Navbar } from '@/components/layout/Navbar';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '이용약관',
  description: 'CERT SecurityAI Lab 서비스 이용약관 — ISMS-P 기반 AI 보안 진단 플랫폼 이용 조건 및 규정',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function Terms() {
  return (
    <div className="min-h-screen bg-[#09090B] text-[#ededef]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 break-keep sm:px-6 lg:px-8">
        <header className="mb-10 border-b border-white/[0.08] pb-6">
          <h1 className="text-2xl font-medium tracking-[-0.03em]">이용약관</h1>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.08em] text-white/30">최종 개정일: 2026년 5월 21일</p>
        </header>

        <div className="space-y-8 text-sm leading-relaxed text-white/55">
          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제1조 (목적)</h2>
            <p>이 약관은 CERT SecurityAI Lab(이하 &quot;서비스&quot;)가 제공하는 보안 자동 진단 플랫폼의 이용과 관련하여 회사와 이용자 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제2조 (정의)</h2>
            <p>① &quot;서비스&quot;란 회사가 제공하는 보안 취약점 진단, AI 분석, ISMS-P Gap 분석, 운영명세서 관리 등의 기능을 의미합니다.</p>
            <p>② &quot;이용자&quot;란 이 약관에 동의하고 서비스를 이용하는 개인 또는 법인을 의미합니다.</p>
            <p>③ &quot;자산&quot;이란 이용자가 서비스에 등록하는 서버, 네트워크, 데이터베이스, 웹 애플리케이션, 클라우드, 엔드포인트 등의 진단 대상을 의미합니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제3조 (약관의 효력 및 변경)</h2>
            <p>① 이 약관은 서비스 화면에 게시하거나 기타의 방법으로 이용자에게 공지함으로써 효력을 발생합니다.</p>
            <p>② 회사는 필요한 경우 약관을 변경할 수 있으며, 변경된 약관은 공지일로부터 7일 후 효력을 발생합니다.</p>
            <p>③ 이용자는 변경된 약관에 동의하지 않을 경우 서비스 이용을 중단할 수 있으며, 계속 이용 시 동의한 것으로 간주됩니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제4조 (서비스의 제공 및 변경)</h2>
            <p>① 회사는 다음과 같은 서비스를 제공합니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>보안 진단 스크립트 다운로드 및 실행</li>
              <li>진단 결과 파일 업로드 및 AI 분석</li>
              <li>ISMS-P 인증 기준 대비 Gap 분석</li>
              <li>보안 운영명세서 관리</li>
              <li>종합 보고서 생성 및 다운로드</li>
            </ul>
            <p className="mt-2">② 회사는 기술적 필요에 따라 서비스의 내용을 변경할 수 있으며, 이 경우 사전에 공지합니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제5조 (회원가입 및 계정 관리)</h2>
            <p>① 이용자는 회사가 정한 가입 양식에 따라 회원정보를 기입하고, 이 약관에 동의함으로써 회원가입을 신청합니다.</p>
            <p>② 회사는 다음 각 호에 해당하는 가입 신청에 대해서는 이를 승낙하지 않을 수 있습니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>타인의 명의를 도용한 경우</li>
              <li>허위 정보를 기재한 경우</li>
              <li>기타 회사가 정한 이용신청 요건을 충족하지 않은 경우</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제6조 (요금제 및 결제)</h2>
            <p>① 서비스의 요금제는 Free, Pro, Enterprise로 구분되며, 각 플랜의 기능과 요금은 요금제 페이지에 명시된 바에 따릅니다.</p>
            <p>② Pro 플랜의 결제는 PayPal을 통해 이루어지며, 월 정기결제 방식으로 운영됩니다. Enterprise 플랜은 별도 문의를 통해 맞춤형 견적으로 진행됩니다.</p>
            <p>③ 환불 정책은 다음과 같습니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li><strong className="font-medium text-white/70">청약 철회:</strong> 결제일로부터 7일 이내에 전액 환불이 가능합니다. (디지털 콘텐츠 이용 이력이 없는 경우에 한함)</li>
              <li><strong className="font-medium text-white/70">중도 해지:</strong> 7일 이후 해지 시 잔여 기간에 대해 일할 계산하여 환불합니다.</li>
              <li><strong className="font-medium text-white/70">Enterprise:</strong> 연간 계약의 경우 계약 조건에 따라 환불이 처리됩니다.</li>
              <li><strong className="font-medium text-white/70">환불 절차:</strong> 문의하기 페이지를 통해 환불 요청을 접수하시면, 영업일 기준 7일 이내에 처리됩니다.</li>
              <li><strong className="font-medium text-white/70">결제 오류:</strong> 중복 결제 또는 시스템 오류로 인한 결제는 전액 환불됩니다.</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제7조 (이용자의 의무)</h2>
            <p>① 이용자는 다음 각 호의 행위를 하여서는 안 됩니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>서비스의 정상적 운영을 방해하는 행위</li>
              <li>다른 이용자의 정보를 무단으로 수집, 이용, 제공하는 행위</li>
              <li>서비스를 이용하여 불법적인 활동을 하는 행위</li>
              <li>진단 스크립트를 무단으로 복제, 배포, 개작하는 행위</li>
            </ul>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제8조 (서비스의 중단)</h2>
            <p>① 회사는 다음 각 호의 경우 서비스 제공을 일시적으로 중단할 수 있습니다:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>시스템 점검, 보수, 공사가 필요한 경우</li>
              <li>정전, 제반 설비의 장애 또는 이용량의 폭주로 서비스가 정상적으로 제공되지 않는 경우</li>
              <li>기타 불가항력적인 사유가 있는 경우</li>
            </ul>
            <p className="mt-2">② 회사는 서비스 중단의 경우 사전에 공지하며, 부득이한 사정으로 사전 공지가 어려운 경우 사후에 공지합니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제9조 (면책조항)</h2>
            <p>① 회사는 진단 결과가 100% 정확함을 보장하지 않으며, 진단 결과는 참고 자료로만 활용되어야 합니다.</p>
            <p>② 이용자가 진단 스크립트를 실행하는 과정에서 발생하는 시스템 장애, 데이터 손실 등에 대해 회사는 책임을 지지 않습니다.</p>
            <p>③ 회사는 이용자가 서비스를 이용함으로써 발생한 손해에 대해 특별한 사정이 없는 한 책임을 지지 않습니다.</p>
          </section>

          <section className="border-t border-white/[0.08] pt-6">
            <h2 className="mb-3 text-base font-medium tracking-[-0.02em] text-[#ededef]">제10조 (관할법원)</h2>
            <p>이 약관과 관련된 분쟁에 대해서는 회사 소재지를 관할하는 법원을 전속 관할법원으로 합니다.</p>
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

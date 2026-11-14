import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-[#0A1628] text-slate-400 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-gradient-to-tr from-blue-600 to-indigo-500 p-2 rounded-lg">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="font-bold text-white">CERT SecurityAI Lab</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼. 단 한 줄의 진단 스크립트로 서버·네트워크 인프라를 즉시 분석합니다.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">제품</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li><Link href="#features" className="hover:text-cyan-400 transition-colors">주요 특징</Link></li>
              <li><Link href="#workflow-section" className="hover:text-cyan-400 transition-colors">진단 흐름</Link></li>
              <li><Link href="/pricing-comparison" className="hover:text-cyan-400 transition-colors">요금제</Link></li>
              <li><Link href="/training" className="hover:text-cyan-400 transition-colors">온라인 교육</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">법적 고지</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li><Link href="/terms" className="hover:text-cyan-400 transition-colors">이용약관</Link></li>
              <li><Link href="/privacy" className="hover:text-cyan-400 transition-colors">개인정보처리방침</Link></li>
              <li><Link href="/notices" className="hover:text-cyan-400 transition-colors">공지사항</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">지원</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li><Link href="/contact" className="hover:text-cyan-400 transition-colors">문의하기</Link></li>
              <li><Link href="/inquiry" className="hover:text-cyan-400 transition-colors">문의사항</Link></li>
              <li>
                <a href="mailto:gimjonghwan319@gmail.com" className="hover:text-cyan-400 transition-colors">
                  gimjonghwan319@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <p>© {new Date().getFullYear()} CERT SecurityAI Lab. All rights reserved.</p>
          <p className="text-slate-700">KISA ISMS-P · AI 보안 자동 진단</p>
        </div>
      </div>
    </footer>
  );
}

import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  return (
    <nav className="bg-[#060D1C] border-b border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <Link href="/" className="text-lg font-bold text-white tracking-tight">
              CERT SecuAudit
            </Link>
          </div>
          <div className="flex items-center space-x-3">
            <Link href="/pricing-comparison" className="text-xs text-slate-400 hover:text-white transition hidden sm:block">
              요금제
            </Link>
            <Link href="/contact" className="text-xs text-slate-400 hover:text-white transition hidden sm:block mr-2">
              문의
            </Link>
            <Link href="/auth/login">
              <Button variant="outline" className="text-xs py-2 px-4 h-auto">로그인</Button>
            </Link>
            <Link href="/auth/register">
              <Button variant="primary" className="text-xs py-2 px-4 h-auto">무료 시작하기</Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

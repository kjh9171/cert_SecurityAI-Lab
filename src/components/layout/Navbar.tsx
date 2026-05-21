import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold text-brand-primary">
              CERT SecuAudit 2.0
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/auth/login">
              <Button variant="outline">로그인</Button>
            </Link>
            <Link href="/auth/register">
              <Button variant="primary">무료 시작하기</Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

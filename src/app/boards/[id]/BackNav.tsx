'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';

export default function BackNav() {
  const { data: session } = useSession();

  const href = session ? '/dashboard' : '/';

  return (
    <Link href={href} className="text-slate-400 hover:text-white transition-colors">
      &larr; {session ? '대시보드로' : '홈으로'}
    </Link>
  );
}

'use client';

import { SessionProvider } from 'next-auth/react';
import { MockDataProvider } from '@/lib/mock-data-context';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <MockDataProvider>
        {children}
      </MockDataProvider>
    </SessionProvider>
  );
}
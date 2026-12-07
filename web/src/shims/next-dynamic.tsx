import React, { Suspense } from 'react';

type Loader = () => Promise<{ default: React.ComponentType<Record<string, unknown>> }>;

interface DynamicOptions {
  loading?: React.ComponentType;
  ssr?: boolean;
}

/**
 * next/dynamic shim.
 * - `ssr: false` is irrelevant in a client-only SPA.
 * - 코드 스플리팅은 React.lazy 로 처리한다.
 */
export default function dynamic(loader: Loader, options: DynamicOptions = {}) {
  const Lazy = React.lazy(loader);
  const Loading = options.loading;

  return function DynamicComponent(props: Record<string, unknown>) {
    return (
      <Suspense fallback={Loading ? <Loading /> : null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}

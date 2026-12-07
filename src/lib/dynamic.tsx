import React, { Suspense } from 'react';

type Loader = () => Promise<{ default: React.ComponentType<any> }>;

interface DynamicOptions {
  loading?: React.ComponentType;
  ssr?: boolean;
}

/**
 * next/dynamic shim.
 * - `ssr: false` is irrelevant in a client-only SPA.
 * - 코드 스플리팅은 React.lazy 로 처리한다.
 */
export default function dynamic<P extends object = Record<string, unknown>>(
  loader: Loader,
  options: DynamicOptions = {},
) {
  const Lazy = React.lazy(loader) as React.ComponentType<P>;
  const Loading = options.loading;

  return function DynamicComponent(props: P) {
    return (
      <Suspense fallback={Loading ? <Loading /> : null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}

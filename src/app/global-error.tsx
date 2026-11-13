'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, background: '#080B11', color: '#f1f5f9', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ maxWidth: 520, width: '100%', textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 64, height: 64, borderRadius: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', marginBottom: 24 }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: '#f87171' }}>!</span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>심각한 오류가 발생했습니다</h1>
            <p style={{ color: '#94a3b8', margin: '0 0 24px', lineHeight: 1.6 }}>
              애플리케이션을 불러오는 중 문제가 발생했습니다. 다시 시도하거나 잠시 후 접속해 주세요.
            </p>
            {error?.digest && (
              <p style={{ fontSize: 12, color: '#64748b', fontFamily: 'ui-monospace, monospace', marginBottom: 24 }}>
                오류 코드: {error.digest}
              </p>
            )}
            <button
              onClick={() => reset()}
              style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#0891b2', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
            >
              다시 시도
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

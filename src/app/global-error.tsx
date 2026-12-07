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
      <body style={{ margin: 0, background: '#09090B', color: '#EDEDEF', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ maxWidth: 520, width: '100%', border: '1px solid rgba(255,255,255,0.08)', background: '#111114', padding: 32, wordBreak: 'keep-all' }}>
            <p style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#f87171', margin: '0 0 16px' }}>Error</p>
            <h1 style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.03em', margin: '0 0 12px' }}>심각한 오류가 발생했습니다</h1>
            <p style={{ color: 'rgba(255,255,255,0.45)', margin: '0 0 24px', lineHeight: 1.7, fontSize: 14 }}>
              애플리케이션을 불러오는 중 문제가 발생했습니다. 다시 시도하거나 잠시 후 접속해 주세요.
            </p>
            {error?.digest && (
              <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: 'ui-monospace, monospace', letterSpacing: '0.08em', marginBottom: 24 }}>
                오류 코드: {error.digest}
              </p>
            )}
            <button
              onClick={() => reset()}
              style={{ padding: '10px 20px', borderRadius: 2, border: '1px solid #EDEDEF', background: '#EDEDEF', color: '#09090B', fontWeight: 500, fontSize: 13, cursor: 'pointer' }}
            >
              다시 시도
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

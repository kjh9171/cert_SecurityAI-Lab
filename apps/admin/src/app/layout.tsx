import { Button, Card } from '@secu-audit/ui';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, padding: 0 }}>
        <div style={{ display: 'flex', minHeight: '100vh' }}>
          {/* Sidebar */}
          <aside style={{ width: '256px', background: '#1E3A5F', padding: '24px', color: 'white' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '48px' }}>Admin Panel</h2>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a href="#" style={{ padding: '12px 16px', borderRadius: '8px', color: 'white', textDecoration: 'none' }}>
                대시보드
              </a>
              <a href="#" style={{ padding: '12px 16px', borderRadius: '8px', color: '#9CA3AF', textDecoration: 'none' }}>
                사용자 관리
              </a>
              <a href="#" style={{ padding: '12px 16px', borderRadius: '8px', color: '#9CA3AF', textDecoration: 'none' }}>
                조직 관리
              </a>
              <a href="#" style={{ padding: '12px 16px', borderRadius: '8px', color: '#9CA3AF', textDecoration: 'none' }}>
                설정
              </a>
            </nav>

            <div style={{ marginTop: 'auto', paddingTop: '24px', borderTop: '1px solid #374151' }}>
              <div style={{ padding: '16px', borderRadius: '8px', backgroundColor: '#374151', marginBottom: '12px' }}>
                <p style={{ fontSize: '14px', color: '#9CA3AF' }}>현재 플랜</p>
                <p style={{ fontSize: '16px', fontWeight: 600 }}>Free</p>
              </div>

              <Button size="sm" style={{ width: '100%' }}>업그레이드</Button>
            </div>
          </aside>

          {/* Main Content */}
          <main style={{ flex: 1, padding: '24px' }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'CERT SecuAudit 2.0 - AI 자동 취약점 진단 및 ISMS-P 갭 분석',
  description: '전문 보안 인력이 없는 중소기업과 스타트업에게 AI 기반 자동 취약점 진단과 ISMS-P 갭 분석을 제공합니다.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <head />
      <body>
        <div style={{ minHeight: '100vh', backgroundColor: '#ffffff' }}>
          {/* Header */}
          <header style={{ padding: '24px', borderBottom: '1px solid #E5E7EB' }}>
            <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1440px', margin: '0 auto' }}>
              <span style={{ fontSize: '24px', fontWeight: 700, color: '#1E3A5F', textDecoration: 'none' }}>
                CERT SecuAudit
              </span>
              <div style={{ display: 'flex', gap: '16px' }}>
                <a href="/onboarding" style={{ padding: '16px 20px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', border: 'none', outline: 'none', minHeight: '44px', background: '#E8F4FD', color: '#1E3A5F', textDecoration: 'none' }}>
                  무료 진단 시작
                </a>
              </div>
            </nav>
          </header>

          {/* Main Content */}
          <main style={{ padding: '24px' }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}

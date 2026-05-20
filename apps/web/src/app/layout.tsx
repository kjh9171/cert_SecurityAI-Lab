import './globals.css'
import Link from 'next/link'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body>
        <div className="min-h-screen bg-white">
          {/* Header */}
          <header style={{ padding: '24px', borderBottom: '1px solid #E5E7EB' }}>
            <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1440px', margin: '0 auto' }}>
              <Link href="/" style={{ fontSize: '24px', fontWeight: 700, color: '#1E3A5F' }}>
                CERT SecuAudit
              </Link>
              <div style={{ display: 'flex', gap: '16px' }}>
                <Link href="/onboarding" className="btn btn-secondary">무료 진단 시작</Link>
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

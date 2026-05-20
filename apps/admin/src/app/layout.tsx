import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'CERT SecuAudit Admin',
  description: '관리자 패널',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-gray-100">{children}</body>
    </html>
  )
}

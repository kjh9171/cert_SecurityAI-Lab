import type { Metadata } from "next"
import "@/styles/globals.css"

export const metadata: Metadata = {
  title: "CERT SecuAudit 2.0 - 보안 자동 진단 플랫폼",
  description: "SMB 와 스타트업의 보안을 위한 CERT Security Lab 의 자동화 보안 스캔 솔루션",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}

import type { Metadata } from 'next';
import { Inter, Nanum_Gothic } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-geist-sans' });
const nanum = Nanum_Gothic({ 
  weight: ['400', '700', '800'], 
  subsets: ['latin'],
  variable: '--font-nanum'
});

export const metadata: Metadata = {
  title: 'CERTLAB AI Inc. | SecuAudit AI Platform',
  description: '중소기업 보안 진단 플랫폼 - KISA 기술적 취약점 가이드 기반 자동화된 서버 진단, AI 기반 분석 보고서, ISMS-P/ISO 27001 컴플라이언스 매핑',
  keywords: '보안진단, ISMS-P, 취약점분석, 서버보안, AI보안',
  openGraph: {
    title: 'CERTLAB AI Inc. | SecuAudit AI Platform',
    description: '중소기업 보안 진단 플랫폼',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'CERTLAB AI Inc.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="dark">
      <body className={`${inter.variable} ${nanum.variable} min-h-screen antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
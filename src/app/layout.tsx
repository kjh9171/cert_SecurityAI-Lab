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

// [규칙 1] SecuAudit 2.0 - 브랜드 정보 (대신 Ailly -> SecuAudit)
const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || 'SecuAudit';
const legalEntity = process.env.NEXT_PUBLIC_LEGAL_ENTITY || 'CERTLAB AI Inc.';
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://audit2microsaas.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: `${brandName} | ${legalEntity} SecuAudit AI Platform`,
    template: '%s | Ailly',
  },
  description: '중소기업 보안 진단 플랫폼 - KISA 기술적 취약점 가이드 기반 자동화된 서버 진단, AI 기반 분석 보고서, ISMS-P/ISO 27001 컴플라이언스 매핑',
  keywords: ['보안진단', 'ISMS-P', 'Ailly', '취약점분석', '서버보안', 'AI보안', 'ISO 27001'],
  authors: [{ name: legalEntity }],
  creator: legalEntity,
  publisher: legalEntity,
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: baseUrl,
    siteName: brandName,
    title: `${brandName} | ${legalEntity} SecuAudit AI Platform`,
    description: '중소기업 보안 진단 플랫폼 - KISA 기술적 취약점 가이드 기반 자동화된 서버 진단, AI 기반 분석 보고서',
    images: [
      {
        url: `${baseUrl}/og-image.svg`,
        width: 1200,
        height: 630,
        alt: `${brandName} SecuAudit AI Platform`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${brandName} | ${legalEntity} SecuAudit AI Platform`,
    description: '중소기업 보안 진단 플랫폼',
    images: [`${baseUrl}/og-image.svg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`${inter.variable} ${nanum.variable} min-h-screen antialiased bg-slate-950 text-white`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
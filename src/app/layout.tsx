import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Toaster } from 'react-hot-toast';

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-kr",
  display: "swap",
  preload: false,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CERT SecurityAI Lab | KISA 기반 AI 보안 자동 진단",
    template: "%s | CERT SecurityAI Lab",
  },
  description: "CERT SecurityAI Lab — KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼. 취약점 분석, Gap 분석, 운영명세서 관리 및 인증 대응을 지원합니다.",
  keywords: ["ISMS-P", "보안 진단", "취약점 분석", "Gap 분석", "운영명세서", "KISA", "보안 자동화", "CERT SecurityAI Lab"],
  applicationName: "CERT SecurityAI Lab",
  authors: [{ name: "CERT SecurityAI Lab" }],
  creator: "CERT SecurityAI Lab",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: siteUrl,
    siteName: "CERT SecurityAI Lab",
    title: "CERT SecurityAI Lab | KISA 기반 AI 보안 자동 진단",
    description: "KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼 — 취약점 분석, Gap 분석, 운영명세서 관리",
  },
  twitter: {
    card: "summary_large_image",
    title: "CERT SecurityAI Lab | KISA 기반 AI 보안 자동 진단",
    description: "KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼 — 취약점 분석, Gap 분석, 운영명세서 관리",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${inter.variable} ${jetbrainsMono.variable} ${notoSansKr.variable}`}>
      <body className="font-sans bg-[#0b1220] text-text-primary antialiased">
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1e293b',
                color: '#fff',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                fontSize: '14px',
              },
              success: {
                iconTheme: { primary: '#22c55e', secondary: '#fff' },
              },
              error: {
                iconTheme: { primary: '#ef4444', secondary: '#fff' },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}

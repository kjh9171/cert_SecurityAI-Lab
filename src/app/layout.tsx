import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: {
    default: "CERT SecurityAI Lab | KISA 기반 AI 보안 자동 진단",
    template: "%s | CERT SecurityAI Lab",
  },
  description: "CERT SecurityAI Lab — KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼. 취약점 분석, Gap 분석, 운영명세서 관리",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="font-sans bg-[#0b1220] text-text-primary">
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

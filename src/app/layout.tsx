import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "CERT SecuAudit 2.0",
  description: "수익형 보안 감사 플랫폼",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="font-sans bg-neutral-bg text-neutral-textPrimary">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}

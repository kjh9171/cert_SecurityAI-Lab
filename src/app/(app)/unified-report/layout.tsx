import type { Metadata } from 'next';
import '../../globals.css';

export const metadata: Metadata = {
  title: '통합 보고서 에디터 - CERT SecuAudit 2.0',
  description: '실시간으로 보안 점검 보고서를 편집하고 미리볼 수 있는 통합 보고서 에디터입니다. 스캔 결과를 기반으로 전문적인 보안 보고서를 생성하고 PDF로 저장할 수 있습니다.',
  keywords: ['보안 보고서', '통합 보고서', '취약점 점검', 'ISMS-P', '보안 진단', 'PDF 보고서'],
  authors: [{ name: 'CERT SecuAudit Team' }],
  creator: 'CERT SecuAudit 2.0',
  publisher: 'CERT SecuAudit',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
};

export default function UnifiedReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <style>{`
        /* 전역 스타일 오버라이드 */
        html, body {
          height: 100%;
          margin: 0;
          padding: 0;
        }
        body {
          background-color: #f8fafc;
          font-family: 'Inter', 'Noto Sans KR', sans-serif;
        }
        /* 인쇄 시 흰 배경 강제 */
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          .print-page {
            border: none !important;
            box-shadow: none !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            page-break-after: always;
          }
        }
      `}</style>
    </>
  );
}
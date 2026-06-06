import type { Metadata } from 'next';
import '../../globals.css';
import './unified-report-layout.css';

export const metadata: Metadata = {
  title: '통합 보고서 에디터 - CERT SecurityAI Lab',
  description: '실시간으로 보안 점검 보고서를 편집하고 미리볼 수 있는 통합 보고서 에디터입니다. 스캔 결과를 기반으로 전문적인 보안 보고서를 생성하고 PDF로 저장할 수 있습니다.',
  keywords: ['보안 보고서', '통합 보고서', '취약점 점검', 'ISMS-P', '보안 진단', 'PDF 보고서'],
  authors: [{ name: 'CERT SecurityAI Lab Team' }],
  creator: 'CERT SecurityAI Lab',
  publisher: 'CERT SecurityAI Lab',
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
  return <>{children}</>;
}
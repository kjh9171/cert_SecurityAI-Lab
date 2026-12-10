'use client';

import { useState } from 'react';
import ReportTemplate from './ReportTemplate';
import { generateReportHtml } from './reportHtmlTemplate';

// Example data - replace with real data from your API
const sampleReportData = {
  targetName: '웹서버#01',
  targetIp: '10.0.0.1',
  version: '1.1',
  scanDate: '2026. 5. 28.',
  score: 63,
  severityCounts: {
    critical: 0,
    high: 3,
    medium: 3,
    low: 2,
  },
  actionItems: [
    {
      id: 1,
      area: '계정/권한 관리',
      priority: '높음',
      severity: 'high' as const,
      title: 'root 계정 SSH 직접 로그인 허용',
      desc: '서버에 root 계정으로 직접 원격 접속(SSH)하는 것이 허용되어 있어 무차별 대입 공격에 취약합니다.',
      recommendation: 'SSH root 직접 로그인 비활성화',
      checkItemCode: 'AUTH-001',
      checkItemName: 'root 계정 SSH 직접 로그인',
      description:
        '서버에 root 계정으로 직접 원격 접속(SSH)하는 것이 허용되어 있어 무차별 대입 공격에 취약합니다.',
      remediation: `1. /etc/ssh/sshd_config 파일을 편집기로 엽니다.
2. PermitRootLogin yes 항목을 찾아 PermitRootLogin no로 변경합니다.
3. SSH 서비스를 재시작합니다. (systemctl restart sshd)`,
    },
    {
      id: 2,
      area: '네트워크 보안',
      priority: '높음',
      severity: 'high' as const,
      title: '방화벽 정책 미설정 (모든 포트 개방)',
      desc: '서버의 방화벽이 활성화되어 있지 않거나, 모든 포트가 외부로 개방되어 있습니다.',
      recommendation: '방화벽 정책 수립 및 적용',
      checkItemCode: 'NET-002',
      checkItemName: '방화벽 정책 설정',
      description:
        '서버의 방화벽이 활성화되어 있지 않거나, 모든 포트가 외부로 개방되어 있습니다.',
      remediation: `1. 서비스에 필수적인 포트(예: 80, 443)만 허용하는 정책을 수립합니다.
2. iptables 또는 firewalld를 사용하여 화이트리스트 기반 접근 제어를 설정합니다.
3. 설정 후 iptables -L 등의 명령어로 정책이 올바르게 적용되었는지 확인합니다.`,
    },
    {
      id: 3,
      area: '서비스 보안',
      priority: '보통',
      severity: 'medium' as const,
      title: '불필요 서비스 가동 중',
      desc: '운영 목적과 무관한 데몬(서비스)이 백그라운드에서 실행 중입니다. 이는 잠재적인 공격 표면을 제공합니다.',
      recommendation: '불필요 서비스 중지 및 비활성화',
      checkItemCode: 'SRV-003',
      checkItemName: '불필요 서비스 가동',
      description:
        '운영 목적과 무관한 데몬(서비스)이 백그라운드에서 실행 중입니다. 이는 잠재적인 공격 표면을 제공합니다.',
      remediation: `1. 현재 실행 중인 서비스 목록을 확인합니다.
2. 사용하지 않는 데몬(예: FTP, Telnet 등)을 중지합니다. (systemctl stop [서비스명])
3. 시스템 재부팅 시 자동 실행되지 않도록 비활성화합니다. (systemctl disable [서비스명])`,
    },
    {
      id: 4,
      area: '패치/업데이트',
      priority: '낮음',
      severity: 'low' as const,
      title: 'OS 및 주요 패키지 보안 패치 미적용',
      desc: '운영체제 커널 및 주요 라이브러리에 대한 최신 보안 업데이트가 누락되어 있습니다.',
      recommendation: '보안 패치 적용',
      checkItemCode: 'PATCH-004',
      checkItemName: 'OS 및 패키지 보안 패치',
      description:
        '운영체제 커널 및 주요 라이브러리에 대한 최신 보안 업데이트가 누락되어 있습니다.',
      remediation: `1. 패키지 관리자를 통해 업데이트 가능한 목록을 확인합니다.
2. 보안 패치가 포함된 업데이트를 실행합니다. (Ubuntu: apt update && apt upgrade, CentOS: yum update)
3. 커널 업데이트 시 시스템 재부팅 일정을 수립하여 적용합니다.`,
    },
  ],
};

export default function ReportTemplateExample() {
  const [showPreview, setShowPreview] = useState(false);

  const handleDownloadHtml = () => {
    const html = generateReportHtml(sampleReportData);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `보안진단보고서_${sampleReportData.targetName}_${sampleReportData.scanDate.replace(/\./g, '')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const html = generateReportHtml(sampleReportData);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setShowPreview(!showPreview)}
          className="border border-[#03c75a] bg-[#03c75a] px-4 py-2 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#03c75a]"
        >
          {showPreview ? '미리보기 숨기기' : '템플릿 미리보기'}
        </button>
        <button
          onClick={handleDownloadHtml}
          className="border border-[#d1d5db] px-4 py-2 text-[12px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#03c75a] hover:text-[#03c75a]"
        >
          HTML 다운로드
        </button>
        <button
          onClick={handlePrint}
          className="border border-[#d1d5db] px-4 py-2 text-[12px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#03c75a] hover:text-[#03c75a]"
        >
          인쇄 / PDF 저장
        </button>
      </div>

      {showPreview && (
        <div className="overflow-hidden border border-[#e5e7eb]">
          <ReportTemplate data={sampleReportData} />
        </div>
      )}
    </div>
  );
}

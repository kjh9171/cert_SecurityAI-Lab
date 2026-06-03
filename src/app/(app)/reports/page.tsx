'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';
import { generateReportHtml } from './reportHtmlTemplate';

interface Report {
  id: string;
  title: string;
  type: string;
  content: string;
  status: string;
  version: string;
  createdAt: string;
  asset: { name: string; type: string; address: string } | null;
}

interface RemediationItem {
  priority: string;
  severity: string;
  title: string;
  desc: string;
  evidenceLog: string;
  recommendation: string;
  impact: string;
  checkItemCode: string;
  checkItemName: string;
  description: string;
  remediation: string;
}

const TYPE_LABELS: Record<string, string> = {
  summary: '요약',
  detailed: '상세',
  gap: '갭분석',
  compliance: '컴플라이언스',
};

const REMEDIATION_ITEMS: RemediationItem[] = [
  {
    priority: '1',
    severity: 'critical',
    title: 'root 계정 SSH 직접 로그인 허용',
    desc: '/etc/ssh/sshd_config에서 PermitRootLogin no 설정 필요',
    evidenceLog: `[2026-05-20 14:23:01] sshd[12345]: Accepted publickey for root from 192.168.1.100 port 52341
[2026-05-20 14:23:01] sshd[12345]: pam_unix(sshd:session): session opened for user root
[2026-05-19 09:15:33] sshd[11234]: Accepted password for root from 10.0.0.55 port 48291
[진단점] root 계정의 직접 SSH 로그인 12건 확인 (최근 30일)
[위험도] 무단 접근 시 전체 시스템 제어 가능`,
    recommendation: `1. /etc/ssh/sshd_config 파일 수정
    PermitRootLogin no
    PasswordAuthentication no
    2. SSH 서비스 재시작: systemctl restart sshd
    3. 일반 계정으로 sudo 권한 부여
    4. 변경 후 접속 테스트 필수`,
    impact: '치명적 - 공격자가 root 계정 무차별 대입 시 전체 시스템 제어 가능',
    checkItemCode: 'SRV-001',
    checkItemName: 'root 계정 원격접속 제한',
    description: 'root 계정으로 SSH 원격접속이 허용되어 있어 무차별 대입 공격에 취약함',
    remediation: '/etc/ssh/sshd_config에서 PermitRootLogin 값을 no로 변경하고 sshd 서비스 재시작',
  },
  {
    priority: '2',
    severity: 'critical',
    title: '방화벽 미설정 (모든 포트 개방)',
    desc: 'iptables 또는 firewalld를 통한 필수 포트만 개방 설정',
    evidenceLog: `[2026-05-20 10:00:00] nmap scan result:
PORT      STATE  SERVICE
22/tcp    open   ssh
23/tcp    open   telnet    <-- 불필요
80/tcp    open   http
443/tcp   open   https
3306/tcp  open   mysql     <-- 외부 개방 위험
3389/tcp  open   rdp       <-- 외부 개방 위험
5432/tcp  open   postgresql <-- 외부 개방 위험
8080/tcp  open   http-proxy
[진단점] 9개 포트 개방 중 4개 불필요/위험 포트 확인
[위험도] 데이터베이스 직접 접근 가능, 원격 제어 노출`,
    recommendation: `1. firewalld 설치 및 활성화: yum install firewalld && systemctl enable firewalld
    2. 필수 포트만 허용:
       firewall-cmd --permanent --add-service=ssh
       firewall-cmd --permanent --add-service=http
       firewall-cmd --permanent --add-service=https
    3. 기본 정책 차단: firewall-cmd --set-default-zone=drop
    4. 방화벽 재시작: firewall-cmd --reload
    5. nmap으로 개방 포트 재확인`,
    impact: '치명적 - 외부에서 DB 직접 접근, 원격 제어 등 다양한 공격 경로 노출',
    checkItemCode: 'NET-001',
    checkItemName: '네트워크 접근통제 정책 존재 여부',
    description: 'ANY-ANY 허용 정책이 존재하여 내부망 불법 접근 위험',
    remediation: 'ANY-ANY 정책 제거 및 최소권한 원칙에 따른 정책 재수립',
  },
  {
    priority: '3',
    severity: 'high',
    title: '패스워드 정책 미적용',
    desc: '/etc/login.defs에서 PASS_MAX_DAYS, PASS_MIN_LEN 설정',
    evidenceLog: `[2026-05-20 11:30:00] /etc/login.defs 확인:
PASS_MAX_DAYS   99999   <-- 영구 사용
PASS_MIN_DAYS   0
PASS_MIN_LEN    5       <-- 5자 미만 허용
PASS_WARN_AGE   7

[2026-05-20 11:30:05] /etc/pam.d/system-auth 확인:
pam_pwquality.so 설정 없음 <-- 복잡성 검사 미구현

[진단점] 패스워드 최대 사용기한 99,999일 (사실상 영구)
패스워드 최소 길이 5자 (권장 8자 이상)
복잡성 검사 미구현
[위험도] 약한 패스워드 무제한 사용 가능`,
    recommendation: `1. /etc/login.defs 수정:
    PASS_MAX_DAYS   90
    PASS_MIN_DAYS   7
    PASS_MIN_LEN    8
    PASS_WARN_AGE   14
    2. /etc/pam.d/system-auth 수정:
    password requisite pam_pwquality.so minlen=8 dcredit=-1 ucredit=-1 lcredit=-1 ocredit=-1
    3. 기존 사용자 패스워드 강제 변경: chage -d 0 <username>`,
    impact: '높음 - 약한 패스워드로 무차별 대입 공격에 취약',
    checkItemCode: 'SRV-002',
    checkItemName: '패스워드 복잡도 설정',
    description: '패스워드 최소 길이가 4자로 설정되어 추측 위험',
    remediation: '/etc/pam.d/system-auth에서 minlen=8, ucredit=-1, lcredit=-1, dcredit=-1, ocredit=-1 설정',
  },
  {
    priority: '4',
    severity: 'high',
    title: '불필요한 서비스 실행 중',
    desc: 'systemctl disable로 불필요 서비스 비활성화',
    evidenceLog: `[2026-05-20 12:00:00] 실행 중 서비스 목록:
● telnet.socket    active (불필요 - 암호화되지 않은 원격접속)
● cups.service     active (불필요 - 프린터 서비스)
● avahi-daemon     active (불필요 - mDNS/DNS-SD)
● rpcbind.service  active (불필요 - NFS 관련)
● vsftpd.service   active (위험 - 암호화되지 않은 파일전송)

[진단점] 5개 불필요/위험 서비스 활성화 확인
[위험도] 각 서비스별 취약점 공격 표면 확대`,
    recommendation: `1. 불필요 서비스 중지 및 비활성화:
    systemctl stop telnet.socket && systemctl disable telnet.socket
    systemctl stop cups.service && systemctl disable cups.service
    systemctl stop avahi-daemon && systemctl disable avahi-daemon
    systemctl stop rpcbind && systemctl disable rpcbind
    systemctl stop vsftpd && systemctl disable vsftpd
    2. 대체 수단 검토 (SFTP, SCP 등)
    3. 필요 서비스만 남기고 재확인: systemctl list-unit-files --state=enabled`,
    impact: '높음 - 불필요 서비스별 취약점 공격 가능',
    checkItemCode: 'SRV-008',
    checkItemName: '불필요한 서비스 제거',
    description: 'telnet, rsh, rlogin 서비스가 활성화되어 있음',
    remediation: '불필요한 서비스 중지 및 비활성화: systemctl stop [service] && systemctl disable [service]',
  },
  {
    priority: '5',
    severity: 'medium',
    title: '로그 회전 설정 미비',
    desc: 'logrotate 설정으로 로그 용량 관리',
    evidenceLog: `[2026-05-20 13:00:00] /var/log 디스크 사용량:
/var/log/messages    2.3GB  <-- 과대
/var/log/secure      1.8GB  <-- 과대
/var/log/syslog      4.1GB  <-- 매우 과대
/var/log/audit/      8.7GB  <-- 심각

[2026-05-20 13:00:05] logrotate 설정 확인:
/etc/logrotate.d/syslog 없음
/etc/logrotate.conf: weekly, rotate 4 (4주만 보관)

[진단점] 로그 파일 용량 과다 (총 16.9GB)
logrotate 설정 미비로 로그 무제한 증가
법정 보관 기간(6개월) 미준수`,
    recommendation: `1. /etc/logrotate.d/custom-servers 생성:
/var/log/messages
/var/log/secure
/var/log/syslog
{
    daily
    rotate 180
    compress
    delaycompress
    missingok
    notifempty
    create 0640 root adm
    size 100M
}
2. 즉시 적용: logrotate -f /etc/logrotate.d/custom-servers
3. 감사로그 별도 설정: /etc/logrotate.d/audit`,
    impact: '보통 - 디스크 부족으로 서비스 장애, 로그 유실 가능',
    checkItemCode: 'SRV-013',
    checkItemName: '시스템 로그 설정',
    description: '시스템 로그 설정이 적절하지 않아 로그 관리 미흡',
    remediation: '적절한 logrotate 설정으로 로그 용량 관리 및 정기적 로그 회전',
  },
];

export default function Reports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Report | null>(null);
  const [selectedRemediation, setSelectedRemediation] = useState<RemediationItem | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => { loadReports(); }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (!reportRef.current) return;

    let reportData: Record<string, unknown> | null = null;
    try {
      reportData = JSON.parse(selected?.content || '{}');
    } catch { /* ignore */ }

    const isUnified = !!(reportData?.reportId && reportData?.checkResults);
    const summary: Record<string, number> = isUnified
      ? { 
          score: (reportData?.score as number) || 0,
          critical: ((reportData as any)?.severityCounts?.critical) || 0,
          high: ((reportData as any)?.severityCounts?.high) || 0,
          medium: ((reportData as any)?.severityCounts?.medium) || 0,
          low: ((reportData as any)?.severityCounts?.low) || 0,
        }
      : ((reportData?.summary as Record<string, number>) || ({} as Record<string, number>));

    const targetName = isUnified ? (reportData as any)?.targetName : selected?.title || '서버';
    const unifiedRemediations = isUnified ? (reportData as any)?.remediationList || [] : [];

    const actionItems = unifiedRemediations.length > 0 
      ? unifiedRemediations.map((item: any, idx: number) => ({
          priority: String(item.priority || idx + 1),
          severity: item.severity || 'medium',
          title: item.checkItemName || item.title || '',
          desc: item.description || '',
          recommendation: item.remediation || '',
          checkItemCode: item.checkItemCode || '',
          checkItemName: item.checkItemName || '',
          description: item.description || '',
          remediation: item.remediation || '',
          checkStandard: item.checkStandard || '',
          evidenceLog: item.evidenceLog || '',
        }))
      : REMEDIATION_ITEMS;

    const html = generateReportHtml({
      targetName,
      version: selected?.version || '1.0',
      score: summary?.score || 0,
      severityCounts: {
        critical: summary?.critical || 0,
        high: summary?.high || 0,
        medium: summary?.medium || 0,
        low: summary?.low || 0,
      },
      actionItems,
      complianceRate: summary?.complianceRate,
      totalItems: summary?.totalItems,
      passedItems: summary?.passedItems,
      failedItems: summary?.failedItems,
      naItems: summary?.naItems || 0,
      assessmentDate: selected?.createdAt ? new Date(selected.createdAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : new Date().toLocaleDateString('ko-KR'),
    });

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `보안진단보고서_${targetName}_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadJSON = () => {
    if (!selected) return;
    const blob = new Blob([selected.content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `보안진단보고서_${selected.title?.replace(/[^0-9a-zA-Z가-힣]/g, '_')}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (selected) {
    let reportData: Record<string, unknown> | null = null;
    try {
      reportData = JSON.parse(selected.content);
    } catch { /* ignore */ }

    // Detect format: UnifiedReport vs old format
    const isUnified = !!(reportData?.reportId && reportData?.checkResults);
    
    // Extract data based on format
    const summary: Record<string, number> = isUnified
      ? { 
          score: (reportData?.score as number) || 0,
          critical: ((reportData as any)?.severityCounts?.critical) || 0,
          high: ((reportData as any)?.severityCounts?.high) || 0,
          medium: ((reportData as any)?.severityCounts?.medium) || 0,
          low: ((reportData as any)?.severityCounts?.low) || 0,
          complianceRate: (reportData?.complianceRate as number) || 0,
          totalItems: (reportData?.totalItems as number) || 0,
          passedItems: (reportData?.passedItems as number) || 0,
          failedItems: (reportData?.failedItems as number) || 0,
          naItems: (reportData?.naItems as number) || 0,
        }
      : ((reportData?.summary as Record<string, number>) || ({} as Record<string, number>));

    const unifiedMappings = isUnified ? (reportData as any)?.ismsMappings || [] : [];
    const unifiedRemediations = isUnified ? (reportData as any)?.remediationList || [] : [];
    const checkResults = isUnified ? (reportData as any)?.checkResults || [] : [];
    const cveAnalysis = (reportData as any)?.cveAnalysis || null;
    const osInfo = (reportData as any)?.osInfo || null;

    const totalVulns = (summary?.critical || 0) + (summary?.high || 0) + (summary?.medium || 0) + (summary?.low || 0);
    const score = summary?.score || 0;
    const scoreColor = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444';

    const severityData = [
      { name: '치명', value: summary?.critical || 0, color: '#DC2626' },
      { name: '높음', value: summary?.high || 0, color: '#F97316' },
      { name: '보통', value: summary?.medium || 0, color: '#EAB308' },
      { name: '낮음', value: summary?.low || 0, color: '#22C55E' },
    ];

    // Remediation detail view
    if (selectedRemediation) {
      return (
        <div className="space-y-6 max-w-5xl mx-auto">
          <button onClick={() => setSelectedRemediation(null)} className="text-sm text-brand-accent hover:underline">
            ← 조치 권고사항으로 돌아가기
          </button>
          <Card>
            <div className="flex items-center gap-3 mb-4">
              <Badge level={selectedRemediation.severity as 'critical' | 'high' | 'medium' | 'low'}>
                {selectedRemediation.severity === 'critical' ? '치명' : selectedRemediation.severity === 'high' ? '높음' : selectedRemediation.severity === 'medium' ? '보통' : '낮음'}
              </Badge>
              <span className="text-text-secondary text-sm">#{selectedRemediation.priority}</span>
              <h2 className="text-xl font-bold text-brand-primary">{selectedRemediation.checkItemName || selectedRemediation.title}</h2>
            </div>
            <div className="mb-6 p-4 bg-[--accent-red]/10 border border-[--accent-red]/30 rounded-lg">
              <p className="text-sm font-bold text-red-400 mb-1">영향도</p>
              <p className="text-sm text-red-300">{selectedRemediation.impact}</p>
            </div>
            <h3 className="text-sm font-bold text-text-primary mb-3">취약점 설명</h3>
            <p className="text-sm text-text-secondary mb-6">{selectedRemediation.description || selectedRemediation.desc}</p>
            <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
              <span className="text-green-500">✅</span> 조치 권고사항
            </h3>
            <div className="bg-[--accent-green]/10 border border-[--accent-green]/30 p-4 rounded-lg text-sm whitespace-pre-wrap">
              {selectedRemediation.remediation || selectedRemediation.recommendation}
            </div>
          </Card>
        </div>
      );
    }

    // Main report view
    return (
      <div ref={reportRef} className="space-y-6 max-w-5xl mx-auto print:space-y-4">
        <div className="flex justify-between items-center print:hidden">
          <button onClick={() => setSelected(null)} className="text-sm text-brand-accent hover:underline">
            ← 목록으로
          </button>
          <div className="flex gap-2">
            <button onClick={handlePrint} className="text-sm px-3 py-1.5 bg-brand-accent text-white rounded-lg hover:opacity-90 transition">
              🖨️ PDF 저장
            </button>
            <button onClick={handleDownloadPDF} className="text-sm px-3 py-1.5 bg-[--bg-elevated] border border-[--border-default] rounded-lg text-text-secondary hover:text-text-primary transition">
              📄 HTML 저장
            </button>
            <button onClick={handleDownloadJSON} className="text-sm px-3 py-1.5 bg-[--bg-elevated] border border-[--border-default] rounded-lg text-text-secondary hover:text-text-primary transition">
              📊 JSON 내보내기
            </button>
          </div>
        </div>

        <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-text-primary tracking-tight">통합 서버 보안 진단 보고서</h1>
              <p className="text-text-secondary mt-2 text-lg">
                {isUnified && (reportData as any)?.targetName 
                  ? `${(reportData as any).targetName} 시스템 안정성 및 취약점 평가 결과`
                  : selected.title}
              </p>
            </div>
            <div className="bg-[--bg-elevated] rounded-xl p-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm border border-[--border-default]">
              <div className="text-text-secondary">진단 대상</div>
              <div className="font-semibold text-text-primary text-right">
                {isUnified && (reportData as any)?.targetName 
                  ? `${(reportData as any).targetName} (${(reportData as any)?.assetType || ''})`
                  : selected.asset ? `${selected.asset.name} (${selected.asset.address})` : '-'}
              </div>
              <div className="text-text-secondary">진단 버전</div>
              <div className="font-semibold text-text-primary text-right">v{selected.version}</div>
              <div className="text-text-secondary">진단 일자</div>
              <div className="font-semibold text-text-primary text-right">{new Date(selected.createdAt).toLocaleDateString('ko-KR')}</div>
            </div>
          </div>
          <div className="mt-6 p-4 bg-accent-yellow/10 border-l-4 border-accent-yellow rounded-r-lg">
            <p className="font-medium text-accent-yellow">⚠ 개요 (Executive Summary)</p>
            <p className="mt-1 text-sm text-text-secondary">
              본 보고서는 {isUnified && (reportData as any)?.targetName ? (reportData as any).targetName : selected.title}에 대해 수행된 다각적 보안 진단 결과입니다.
              {' '}전체 {summary?.totalItems || 0}개 점검 항목 중 <strong className="text-text-primary">{summary?.passedItems || 0}개 양호</strong>,
              {' '}<strong className="text-accent-red">{summary?.failedItems || 0}개 취약</strong>, {summary?.naItems || 0}개 N/A로
              {' '}종합 보안 점수는 <strong className={`${score >= 80 ? 'text-accent-green' : score >= 60 ? 'text-accent-yellow' : 'text-accent-red'}`}>{score}/100 ({score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'} 단계)</strong>입니다.
              {summary?.failedItems && summary.failedItems > 0 ? (
                <span> 특히 <strong className="text-accent-red">{summary?.critical || 0}건의 치명적</strong> 취약점과 <strong className="text-accent-yellow">{summary?.high || 0}건의 높은</strong> 위험 취약점이 발견되어 신속한 조치가 필요합니다.</span>
              ) : (
                <span> 시스템이 비교적 안정적인 상태를 유지하고 있습니다.</span>
              )}
            </p>
          </div>
        </div>

        {(summary?.totalItems !== undefined || summary?.passedItems !== undefined) && (
          <div className="grid grid-cols-5 gap-3">
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-text-primary">{summary?.totalItems || 0}</p>
              <p className="text-[10px] text-text-secondary">전체 항목</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-accent-green">{summary?.passedItems || 0}</p>
              <p className="text-[10px] text-text-secondary">양호</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-accent-red">{summary?.failedItems || 0}</p>
              <p className="text-[10px] text-text-secondary">취약</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-accent-yellow">{summary?.naItems || 0}</p>
              <p className="text-[10px] text-text-secondary">N/A</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-accent-cyan">{summary?.complianceRate || score}%</p>
              <p className="text-[10px] text-text-secondary">준수율</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
            <h2 className="text-xl font-bold text-text-primary mb-2">종합 보안 점수</h2>
            <p className="text-sm text-text-secondary mb-6">현재 서버의 전반적인 보안 상태를 100점 만점으로 환산한 지표입니다.</p>
            <div className="relative flex items-center justify-center h-48">
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black" style={{ color: scoreColor }}>{score}</span>
                <span className="text-sm text-text-secondary mt-1">/ 100 ({score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'})</span>
              </div>
              <svg className="w-48 h-48 transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border-default)" strokeWidth="8" strokeDasharray="188.5" strokeDashoffset="47.12" strokeLinecap="round"/>
                <circle cx="50" cy="50" r="40" fill="none" stroke={scoreColor} strokeWidth="8" strokeDasharray="188.5" strokeDashoffset={188.5 - (188.5 * score * 0.75) / 100} strokeLinecap="round"/>
              </svg>
            </div>
          </div>

          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
            <h2 className="text-xl font-bold text-text-primary mb-2">취약점 심각도 분포</h2>
            <p className="text-sm text-text-secondary mb-6">발견된 취약점을 위험 수준에 따라 분류한 현황입니다.</p>
            <div className="grid grid-cols-4 gap-2 mb-6">
              <div className="bg-accent-red/10 p-3 rounded-lg text-center border border-accent-red/20">
                <div className="text-accent-red text-xs font-bold mb-1">치명</div>
                <div className="text-2xl font-bold text-accent-red">{summary?.critical || 0}</div>
              </div>
              <div className="bg-accent-yellow/10 p-3 rounded-lg text-center border border-accent-yellow/20">
                <div className="text-accent-yellow text-xs font-bold mb-1">높음</div>
                <div className="text-2xl font-bold text-accent-yellow">{summary?.high || 0}</div>
              </div>
              <div className="bg-accent-blue/10 p-3 rounded-lg text-center border border-accent-blue/20">
                <div className="text-accent-blue text-xs font-bold mb-1">보통</div>
                <div className="text-2xl font-bold text-accent-blue">{summary?.medium || 0}</div>
              </div>
              <div className="bg-accent-green/10 p-3 rounded-lg text-center border border-accent-green/20">
                <div className="text-accent-green text-xs font-bold mb-1">낮음</div>
                <div className="text-2xl font-bold text-accent-green">{summary?.low || 0}</div>
              </div>
            </div>
            <div className="flex items-end justify-around h-32 gap-2">
              {severityData.map((item) => (
                <div key={item.name} className="flex flex-col items-center flex-1">
                  <div
                    className="w-full rounded-t-md transition-all"
                    style={{
                      height: `${totalVulns > 0 ? (item.value / totalVulns) * 100 : 0}%`,
                      backgroundColor: item.color,
                      minHeight: item.value > 0 ? '8px' : '0',
                    }}
                  />
                  <span className="text-xs text-text-secondary mt-2 font-medium">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Previous scan comparison */}
        {reports.length > 1 && (() => {
          const currentIdx = reports.findIndex(r => r.id === selected.id);
          const prevReport = currentIdx < reports.length - 1 ? reports[currentIdx + 1] : null;
          if (!prevReport) return null;
          let prevData: Record<string, unknown> | null = null;
          try { prevData = JSON.parse(prevReport.content); } catch { /* ignore */ }
          const prevSummary = prevData?.summary as Record<string, number> | undefined;
          const prevScore = prevSummary?.score || 0;
          const prevIsUnified = !!(prevData?.reportId && prevData?.checkResults);
          const prevSevCounts = prevIsUnified
            ? { critical: (prevData as any)?.severityCounts?.critical || 0 }
            : { critical: prevSummary?.critical || 0 };
          const scoreDiff = score - prevScore;
          const diffColor = scoreDiff > 0 ? '#22C55E' : scoreDiff < 0 ? '#EF4444' : '#94A3B8';
          return (
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4v16h18M7 16l4-8 4 4 4-6" />
                  </svg>
                  <h3 className="text-sm font-bold text-text-primary">이전 진단 대비 점수 추이</h3>
                </div>
                <div className="flex items-center gap-4 text-xs text-text-secondary">
                  <span>이전: {new Date(prevReport.createdAt).toLocaleDateString('ko-KR')}</span>
                  <span className="font-bold" style={{ color: diffColor }}>
                    {scoreDiff > 0 ? '▲' : scoreDiff < 0 ? '▼' : '―'} {Math.abs(scoreDiff).toFixed(1)}점
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4">
                <div className="flex-1 bg-[--bg-elevated] rounded-lg p-3">
                  <span className="text-[10px] text-text-secondary">이전</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-lg font-black" style={{ color: prevScore >= 80 ? '#22C55E' : prevScore >= 60 ? '#F59E0B' : '#EF4444' }}>{prevScore.toFixed(1)}</span>
                    <span className="text-[10px] text-text-secondary">/100</span>
                  </div>
                  <div className="flex gap-2 mt-1">
                    {prevSevCounts.critical > 0 && <span className="text-[10px] text-accent-red">{prevSevCounts.critical} 치명</span>}
                  </div>
                </div>
                <div className="text-center">
                  <svg className="w-6 h-6" fill="none" stroke={diffColor} strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d={scoreDiff >= 0 ? "M17 8l4 4m0 0l-4 4m4-4H3" : "M7 16l-4-4m0 0l4-4m-4 4h18"} />
                  </svg>
                </div>
                <div className="flex-1 bg-[--bg-elevated] rounded-lg p-3">
                  <span className="text-[10px] text-text-secondary">현재</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-lg font-black" style={{ color: scoreColor }}>{score.toFixed(1)}</span>
                    <span className="text-[10px] text-text-secondary">/100</span>
                  </div>
                  <div className="flex gap-2 mt-1">
                    {summary?.critical && summary.critical > 0 && <span className="text-[10px] text-accent-red">{summary.critical} 치명</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {isUnified && checkResults.length > 0 && (
          <Card>
            <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">점검 항목별 진단 결과</h3>
            <p className="text-xs text-text-secondary mb-4">각 항목의 코드, 점검명, 중요도, 결과, 점수를 확인할 수 있습니다.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[--bg-elevated] text-text-secondary">
                    <th className="px-3 py-2 text-left">코드</th>
                    <th className="px-3 py-2 text-left">카테고리</th>
                    <th className="px-3 py-2 text-left">점검 항목</th>
                    <th className="px-3 py-2 text-center">중요도</th>
                    <th className="px-3 py-2 text-center">결과</th>
                    <th className="px-3 py-2 text-center">점수</th>
                    <th className="px-3 py-2 text-center">근거</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[--border-default]">
                  {checkResults.map((item: any, idx: number) => {
                    const resultColor = item.result === 'PASS' ? 'text-green-400' : item.result === 'FAIL' ? 'text-red-400' : 'text-slate-400';
                    const bgColor = item.result === 'PASS' ? 'bg-green-900/20' : item.result === 'FAIL' ? 'bg-red-900/20' : 'bg-slate-900/20';
                    const hasEvidence = item.checkStandard || item.remediation;
                    return (
                      <tr key={idx} className="hover:bg-[--bg-hover] transition">
                        <td className="px-3 py-2 font-mono text-brand-accent text-[10px]">{item.code}</td>
                        <td className="px-3 py-2">
                          <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">{item.category}</span>
                        </td>
                        <td className="px-3 py-2 text-text-primary">{item.checkName}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                            item.importance === '상' ? 'bg-red-900/30 text-red-300' :
                            item.importance === '중' ? 'bg-amber-900/30 text-amber-300' : 'bg-blue-900/30 text-blue-300'
                          }`}>
                            {item.importance}
                          </span>
                        </td>
                        <td className={`px-3 py-2 text-center font-bold ${resultColor}`}>
                          <span className={`px-2 py-0.5 rounded ${bgColor}`}>
                            {item.result === 'PASS' ? '양호' : item.result === 'FAIL' ? '취약' : 'N/A'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center text-text-secondary font-mono text-[10px]">
                          {item.score}/{item.maxScore}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {hasEvidence ? (
                            <details className="group relative">
                              <summary className="text-[10px] text-brand-accent cursor-pointer hover:text-cyan-300 list-none flex items-center gap-1 justify-center">
                                <span>기준</span>
                                <span className="text-[8px] opacity-60 group-open:rotate-180 transition">▼</span>
                              </summary>
                              <div className="absolute right-0 top-6 z-40 w-72 p-3 rounded-lg border border-slate-700/60 bg-[#0f172a] shadow-xl text-left">
                                <p className="text-[10px] text-text-secondary leading-relaxed mb-2">
                                  <span className="text-[9px] font-bold text-slate-400 block mb-1">점검 기준</span>
                                  {item.checkStandard || '정보 없음'}
                                </p>
                                {item.remediation && (
                                  <p className="text-[10px] text-accent-green leading-relaxed pt-2 border-t border-slate-700/40">
                                    <span className="text-[9px] font-bold block mb-1">조치 방법</span>
                                    {item.remediation}
                                  </p>
                                )}
                              </div>
                            </details>
                          ) : (
                            <span className="text-[10px] text-slate-600">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
          <h3 className="text-lg font-bold text-text-primary mb-3 flex items-center gap-2">
            <span className="text-accent-cyan text-xl">✓</span> ISMS-P 통제항목 매핑
          </h3>
          {isUnified && unifiedMappings.length > 0 ? (
            <>
              <p className="text-xs text-text-secondary mb-4">
                진단 결과에 매핑된 ISMS-P 통제항목만 표시됩니다. (총 {unifiedMappings.length}개 항목)
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[--bg-elevated] text-text-secondary">
                      <th className="px-3 py-2 text-left">통제영역</th>
                      <th className="px-3 py-2 text-center">통제코드</th>
                      <th className="px-3 py-2 text-left">통제항목명</th>
                      <th className="px-3 py-2 text-left">매핑 점검항목</th>
                      <th className="px-3 py-2 text-center">진단결과</th>
                      <th className="px-3 py-2 text-center">영향도</th>
                      <th className="px-3 py-2 text-center">KISA 기준</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[--border-default]">
                    {unifiedMappings.map((m: any, idx: number) => (
                      <tr key={idx} className="hover:bg-[--bg-hover] transition">
                        <td className="px-3 py-2 font-medium text-brand-accent text-[10px]">{m.domain}</td>
                        <td className="px-3 py-2 text-center font-mono text-brand-accent text-[10px]">{m.controlId}</td>
                        <td className="px-3 py-2 text-text-primary">{m.title}</td>
                        <td className="px-3 py-2 text-text-secondary text-[10px] font-mono">
                          {m.checkItemCode} - {m.checkItemName}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            m.result === '양호' ? 'text-accent-green bg-accent-green/10' :
                            m.result === '취약' ? 'text-accent-red bg-accent-red/10' :
                            'text-text-secondary bg-[--bg-elevated]'
                          }`}>
                            {m.result}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] ${
                            m.impactLevel === 'High' ? 'text-accent-red' :
                            m.impactLevel === 'Medium' ? 'text-accent-yellow' : 'text-accent-blue'
                          }`}>
                            {m.impactLevel}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <a
                            href={`https://isms.kisa.or.kr/main/ispims/notice/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[9px] text-brand-accent hover:text-cyan-300 underline underline-offset-2"
                          >
                            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                            KISA
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-text-secondary">ISMS-P 매핑 데이터가 없습니다.</p>
              <p className="text-xs text-text-secondary mt-2">서버 진단을 실행하면 자동으로 ISMS-P 통제항목과 매핑됩니다.</p>
              <Link href="/scan" className="inline-block mt-4">
                <Button variant="outline" className="text-xs py-1.5 h-auto">서버 진단 하러가기</Button>
              </Link>
            </div>
          )}
        </div>

        {cveAnalysis && cveAnalysis.total > 0 && (
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
            <h3 className="text-lg font-bold text-text-primary mb-3 flex items-center gap-2">
              <span className="text-accent-cyan text-xl">⚠</span> 관련 CVE 취약점 분석
            </h3>
            <p className="text-xs text-text-secondary mb-4">
              {osInfo?.osName || '서버'} 환경에서 발견된 관련 CVE 취약점입니다. (총 {cveAnalysis.total}건)
            </p>
            
            <div className="grid grid-cols-4 gap-3 mb-4">
              <div className="text-center p-3 bg-accent-red/10 border border-accent-red/20 rounded-lg">
                <p className="text-xl font-bold text-accent-red">{cveAnalysis.critical}</p>
                <p className="text-[10px] text-text-secondary">치명적</p>
              </div>
              <div className="text-center p-3 bg-accent-yellow/10 border border-accent-yellow/20 rounded-lg">
                <p className="text-xl font-bold text-accent-yellow">{cveAnalysis.high}</p>
                <p className="text-[10px] text-text-secondary">높음</p>
              </div>
              <div className="text-center p-3 bg-accent-blue/10 border border-accent-blue/20 rounded-lg">
                <p className="text-xl font-bold text-accent-blue">{cveAnalysis.medium}</p>
                <p className="text-[10px] text-text-secondary">보통</p>
              </div>
              <div className="text-center p-3 bg-accent-green/10 border border-accent-green/20 rounded-lg">
                <p className="text-xl font-bold text-accent-green">{cveAnalysis.low}</p>
                <p className="text-[10px] text-text-secondary">낮음</p>
              </div>
            </div>

            {cveAnalysis.topCVEs && cveAnalysis.topCVEs.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-text-primary mb-2">주요 CVE 목록</h4>
                {cveAnalysis.topCVEs.map((cve: any, idx: number) => {
                  const sevColor = cve.severity === 'critical' ? 'border-accent-red/30 bg-accent-red/5' :
                                   cve.severity === 'high' ? 'border-accent-yellow/30 bg-accent-yellow/5' :
                                   cve.severity === 'medium' ? 'border-accent-blue/30 bg-accent-blue/5' :
                                   'border-accent-green/30 bg-accent-green/5';
                  return (
                    <div key={idx} className={`border rounded-lg p-3 ${sevColor}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <a
                              href={`https://nvd.nist.gov/vuln/detail/${cve.cveId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-mono font-bold text-brand-accent hover:text-cyan-300 underline underline-offset-2"
                            >
                              {cve.cveId} ↗
                            </a>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                              cve.severity === 'critical' ? 'bg-accent-red/20 text-accent-red' :
                              cve.severity === 'high' ? 'bg-accent-yellow/20 text-accent-yellow' :
                              cve.severity === 'medium' ? 'bg-accent-blue/20 text-accent-blue' :
                              'bg-accent-green/20 text-accent-green'
                            }`}>
                              {cve.severity === 'critical' ? '치명' : cve.severity === 'high' ? '높음' : cve.severity === 'medium' ? '보통' : '낮음'}
                            </span>
                            {cve.cvssScore && (
                              <span className="text-[10px] text-text-secondary">CVSS: {cve.cvssScore.toFixed(1)}</span>
                            )}
                          </div>
                          <p className="text-xs text-text-secondary line-clamp-2">{cve.description}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {cveAnalysis && cveAnalysis.total === 0 && (
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
            <h3 className="text-lg font-bold text-text-primary mb-3 flex items-center gap-2">
              <span className="text-accent-cyan text-xl">⚠</span> 관련 CVE 취약점 분석
            </h3>
            <div className="text-center py-6">
              <p className="text-sm text-text-secondary">관련 CVE 취약점이 발견되지 않았습니다.</p>
              <p className="text-xs text-text-secondary mt-2">시스템이 최신 상태이거나 해당 환경에 대한 CVE 데이터가 없습니다.</p>
            </div>
          </div>
        )}

        {isUnified && (reportData as any)?.overallAssessment && (
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
            <h3 className="text-lg font-bold text-text-primary mb-3 flex items-center gap-2">
              <span className="text-accent-cyan text-xl">📋</span> 총평
            </h3>
            <div className="p-4 bg-[--bg-elevated] border border-[--border-default] rounded-xl">
              <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                {(reportData as any)?.overallAssessment}
              </p>
            </div>
            {(reportData as any)?.assessmentDate && (
              <p className="text-[10px] text-text-secondary mt-3 text-right">
                평가일: {(reportData as any)?.assessmentDate}
              </p>
            )}
          </div>
        )}

        <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6">
          <h3 className="text-lg font-bold text-text-primary mb-3 flex items-center gap-2">
            <span className="text-accent-cyan text-xl">🔧</span> 상세 조치 권고 사항 (Action Plan)
          </h3>
          <p className="text-sm text-text-secondary mb-4">
            각 영역별로 발견된 취약점 내역과 관리자 조치 가이드입니다. 항목을 클릭하여 상세 조치 방법을 확인하세요.
          </p>
          {isUnified && unifiedRemediations.length > 0 ? (
            <div className="space-y-3">
              {unifiedRemediations.map((item: any) => (
                <div
                  key={item.priority}
                  className="border border-[--border-default] rounded-xl bg-[--bg-elevated] overflow-hidden transition-all hover:border-accent-cyan/30 hover:shadow-glow cursor-pointer"
                  onClick={() => setSelectedRemediation(item)}
                >
                  <div className="p-4 md:p-5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Badge level={item.severity as 'critical' | 'high' | 'medium' | 'low'}>
                        {item.severity === 'critical' ? '치명' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '보통' : '낮음'}
                      </Badge>
                      <div>
                        <div className="text-xs text-text-secondary font-medium mb-0.5">{item.category || '조치 권고사항'}</div>
                        <h4 className="text-base font-bold text-text-primary">{item.checkItemName}</h4>
                      </div>
                    </div>
                    <span className="text-brand-accent text-sm shrink-0">→</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {REMEDIATION_ITEMS.map((item) => (
                <div
                  key={item.priority}
                  className="border border-[--border-default] rounded-xl bg-[--bg-elevated] overflow-hidden transition-all hover:border-accent-cyan/30 hover:shadow-glow cursor-pointer"
                  onClick={() => setSelectedRemediation(item)}
                >
                  <div className="p-4 md:p-5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Badge level={item.severity as 'critical' | 'high' | 'medium' | 'low'}>
                        {item.severity === 'critical' ? '치명' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '보통' : '낮음'}
                      </Badge>
                      <div>
                        <div className="text-xs text-text-secondary font-medium mb-0.5">#{item.priority} {item.checkItemCode}</div>
                        <h4 className="text-base font-bold text-text-primary">{item.checkItemName || item.title}</h4>
                      </div>
                    </div>
                    <span className="text-brand-accent text-sm shrink-0">→</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-[--border-default]">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">보고서</h1>
          <p className="text-sm text-text-secondary mt-1">AI 분석 결과를 기반으로 한 보안 진단 보고서입니다.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-text-secondary">로딩 중...</div>
      ) : reports.length > 0 ? (
        <div className="space-y-3">
          {reports.map((r) => {
            let rData: Record<string, unknown> | null = null;
            try { rData = JSON.parse(r.content); } catch { /* ignore */ }
            const summary = rData?.summary as Record<string, number> | undefined;
            const score = summary?.score || 0;

            // Unified report format extraction
            const isUnified = !!(rData?.reportId && rData?.checkResults);
            const sevCounts = isUnified
              ? { critical: (rData as any)?.severityCounts?.critical || 0, high: (rData as any)?.severityCounts?.high || 0, medium: (rData as any)?.severityCounts?.medium || 0, low: (rData as any)?.severityCounts?.low || 0 }
              : { critical: summary?.critical || 0, high: summary?.high || 0, medium: summary?.medium || 0, low: summary?.low || 0 };
            const totalVulns = sevCounts.critical + sevCounts.high + sevCounts.medium + sevCounts.low;
            const scoreColor = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444';
            const severityLabel = score >= 80 ? '양호' : score >= 60 ? '주의' : '위험';

            return (
              <Card
                key={r.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelected(r)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0"
                      style={{ backgroundColor: `${scoreColor}18` }}
                    >
                      <span className="text-xl font-black" style={{ color: scoreColor }}>{score}</span>
                      <span className="text-[9px] font-bold tracking-tight" style={{ color: scoreColor, opacity: 0.7 }}>{severityLabel}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge level={r.status === 'published' ? 'low' : 'medium'}>
                          {TYPE_LABELS[r.type] || r.type}
                        </Badge>
                        <h3 className="font-medium text-text-primary text-sm truncate max-w-[320px]">{r.title}</h3>
                      </div>
                      {r.asset && (
                        <p className="text-xs text-text-secondary mt-1">
                          {r.asset.name} • {r.asset.address}
                        </p>
                      )}
                      {totalVulns > 0 && (
                        <div className="flex items-center gap-2 mt-1.5">
                          {sevCounts.critical > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-red/15 text-accent-red">{sevCounts.critical} 치명</span>}
                          {sevCounts.high > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-yellow/15 text-accent-yellow">{sevCounts.high} 높음</span>}
                          {sevCounts.medium > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-blue/15 text-accent-blue">{sevCounts.medium} 보통</span>}
                          {sevCounts.low > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-green/15 text-accent-green">{sevCounts.low} 낮음</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-text-secondary">v{r.version}</span>
                    <span className="text-xs text-text-secondary whitespace-nowrap">
                      {new Date(r.createdAt).toLocaleDateString('ko-KR')}
                    </span>
                    <span className="text-brand-accent">→</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📄</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">보고서가 없습니다</h3>
          <p className="text-sm text-text-secondary mb-6">서버진단 후 AI 분석을 실행하면 보고서가 자동 생성됩니다.</p>
          <Link href="/scan">
            <Button variant="primary">서버진단 하러가기</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Link from 'next/link';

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

interface ControlMapping {
  area: string;
  code: string;
  title: string;
  y: number;
  p: number;
  n: number;
  detail: string;
  findings: string[];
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

interface CheckItemResult {
  id: string;
  code: string;
  category: string;
  checkName: string;
  severity: string;
  result: 'PASS' | 'FAIL' | 'N/A';
  score: number;
  maxScore: number;
  detail?: string;
}

interface ISMSControlMapping {
  controlId: string;
  domain: string;
  title: string;
  checkItemCode: string;
  checkItemName: string;
  result: string;
  impactLevel: string;
}

interface RemediationRecommendation {
  priority: number;
  checkItemCode: string;
  checkItemName: string;
  severity: string;
  category: string;
  description: string;
  remediation: string;
  impact: string;
}

const TYPE_LABELS: Record<string, string> = {
  summary: '요약',
  detailed: '상세',
  gap: '갭분석',
  compliance: '컴플라이언스',
};

const CONTROL_MAPPINGS: ControlMapping[] = [
  {
    area: '물리적 보안',
    code: 'PHY-01',
    title: '보안구역 접근통제',
    y: 8, p: 2, n: 1,
    detail: '서버실 및 주요 시설에 대한 물리적 접근통제 현황 점검',
    findings: ['서버실 출입기록 미비 (3건)', 'CCTV 사각지대 존재 (2곳)', '보안구역 출입카드 미부여 인원 2명'],
  },
  {
    area: '접근통제',
    code: 'ACC-01',
    title: '시스템 접근제한',
    y: 12, p: 3, n: 2,
    detail: '시스템 및 애플리케이션 접근권한 적정성 점검',
    findings: ['불필요한 관리자 계정 5개 존재', '퇴사자 계정 미삭제 (3건)', '공유 계정 사용 (admin/root)', '패스워드 정책 미적용 서버 4대'],
  },
  {
    area: '암호화',
    code: 'CRY-01',
    title: '중요정보 암호화',
    y: 6, p: 1, n: 0,
    detail: '저장 및 전송 중인 중요정보 암호화 적용 현황',
    findings: ['DB 중요 컬럼 평문 저장 (주민번호, 계좌번호)', 'SSL/TLS 미적용 내부 서비스 2건'],
  },
  {
    area: '로그관리',
    code: 'LOG-01',
    title: '접속로그 기록 및 관리',
    y: 5, p: 4, n: 3,
    detail: '시스템 접속 및 운영 로그의 기록·보관·분석 현황',
    findings: ['로그 보관 기간 3개월 미만 (법정 6개월)', '로그 무결성 검증 미구현', '重要 시스템 로그 미수집 (3대)', '로그 분석 주기 미준수'],
  },
  {
    area: '네트워크 보안',
    code: 'NET-01',
    title: '방화벽 설치·운영',
    y: 10, p: 2, n: 1,
    detail: '네트워크 경계방어 및 방화벽 정책 적정성 점검',
    findings: ['방화벽 정책 120일 이상 미검토', '불필요한 포트 개방 (23, 3389)', 'DMZ 구간 분리 미흡', '내부망 방화벽 미구축'],
  },
];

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
  const [selectedControl, setSelectedControl] = useState<ControlMapping | null>(null);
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
    const printWindow = window.open('', '_blank');
    if (!printWindow || !reportRef.current) return;

    const content = reportRef.current.innerHTML;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>보안 진단 보고서</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #1a1a2e; }
          h1 { color: #00B4D8; font-size: 24px; border-bottom: 2px solid #00B4D8; padding-bottom: 10px; }
          h2 { color: #00B4D8; font-size: 18px; margin-top: 30px; }
          h3 { font-size: 14px; color: #666; text-transform: uppercase; }
          .score-circle { width: 100px; height: 100px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 20px auto; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; }
          .badge-critical { background: #FEE2E2; color: #DC2626; }
          .badge-high { background: #FFF7ED; color: #F97316; }
          .badge-medium { background: #FEF9C3; color: #EAB308; }
          .badge-low { background: #DCFCE7; color: #22C55E; }
          table { width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 12px; }
          th { background: #f3f4f6; padding: 8px; text-align: left; font-weight: 600; }
          td { padding: 8px; border-bottom: 1px solid #e5e7eb; }
          .finding { background: #f9fafb; padding: 8px; margin: 4px 0; border-left: 3px solid #00B4D8; font-size: 11px; }
          .recommendation { background: #f0fdf4; padding: 10px; margin: 8px 0; border-left: 3px solid #22C55E; font-size: 11px; white-space: pre-wrap; }
          .evidence { background: #1e1e1e; color: #d4d4d4; padding: 10px; margin: 8px 0; font-family: monospace; font-size: 10px; white-space: pre-wrap; border-radius: 4px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="border: none; font-size: 28px;">CERT SecuAudit 2.0</h1>
          <p style="color: #666; font-size: 14px;">보안 진단 보고서</p>
          <p style="color: #999; font-size: 12px;">생성일: ${new Date().toLocaleDateString('ko-KR')}</p>
        </div>
        ${content}
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #999; font-size: 10px;">
          <p>© 2026 CERT SecuAudit 2.0 - AI 기반 보안 자동 진단 플랫폼</p>
          <p>본 보고서는 자동 생성된 것이며, 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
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

    const totalVulns = (summary?.critical || 0) + (summary?.high || 0) + (summary?.medium || 0) + (summary?.low || 0);
    const score = summary?.score || 0;
    const scoreColor = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444';

    const severityData = [
      { name: '치명', value: summary?.critical || 0, color: '#DC2626' },
      { name: '높음', value: summary?.high || 0, color: '#F97316' },
      { name: '보통', value: summary?.medium || 0, color: '#EAB308' },
      { name: '낮음', value: summary?.low || 0, color: '#22C55E' },
    ];

    const pieData = severityData.filter(d => d.value > 0);

    // ISMS-P mapping detail view
    if (selectedControl) {
      const total = selectedControl.y + selectedControl.p + selectedControl.n;
      const rate = total > 0 ? Math.round(((selectedControl.y + selectedControl.p * 0.5) / total) * 100) : 0;
      return (
        <div className="space-y-6 max-w-5xl mx-auto">
          <button onClick={() => setSelectedControl(null)} className="text-sm text-brand-accent hover:underline">
            ← 통제항목 매핑으로 돌아가기
          </button>
          <Card>
            <div className="flex items-center gap-3 mb-4">
              <Badge level="neutral">{selectedControl.code}</Badge>
              <h2 className="text-xl font-bold text-brand-primary">{selectedControl.title}</h2>
            </div>
            <p className="text-sm text-text-secondary mb-6">{selectedControl.detail}</p>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-[--accent-green]/10 rounded-lg">
                <div className="text-2xl font-bold text-green-400">{selectedControl.y}</div>
                <span className="text-xs text-text-secondary">적합</span>
              </div>
              <div className="text-center p-3 bg-[--accent-yellow]/10 rounded-lg">
                <div className="text-2xl font-bold text-amber-400">{selectedControl.p}</div>
                <span className="text-xs text-text-secondary">부분적합</span>
              </div>
              <div className="text-center p-3 bg-[--accent-red]/10 rounded-lg">
                <div className="text-2xl font-bold text-red-400">{selectedControl.n}</div>
                <span className="text-xs text-text-secondary">미적합</span>
              </div>
              <div className="text-center p-3 bg-[--accent-cyan]/10 rounded-lg">
                <div className="text-2xl font-bold text-cyan-400">{rate}%</div>
                <span className="text-xs text-text-secondary">준수율</span>
              </div>
            </div>
            <h3 className="text-sm font-bold text-text-primary mb-3">진단 내역</h3>
            <div className="space-y-2">
              {(selectedControl.findings || []).map((finding: string, idx: number) => (
                <div key={idx} className="p-3 bg-[--bg-elevated] border border-[--border-default] rounded-lg text-sm">
                  <span className="text-brand-accent font-bold mr-2">#{idx + 1}</span>
                  {finding}
                </div>
              ))}
              {(!selectedControl.findings || selectedControl.findings.length === 0) && (
                <p className="text-sm text-text-secondary text-center py-4">상세 진단 내역이 없습니다.</p>
              )}
            </div>
          </Card>
        </div>
      );
    }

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
            <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={handleDownloadPDF}>📥 PDF 다운로드</Button>
            <Button variant="primary" className="text-xs py-1.5 h-auto" onClick={handlePrint}>🖨️ 인쇄</Button>
          </div>
        </div>

        {/* 보고서 헤더 */}
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Badge level={selected.status === 'published' ? 'low' : selected.status === 'archived' ? 'neutral' : 'medium'}>
              {selected.status === 'published' ? '게시됨' : selected.status === 'archived' ? '아카이브' : '임시'}
            </Badge>
            <span className="text-xs text-text-secondary">v{selected.version}</span>
            <span className="text-xs text-text-secondary">|</span>
            <span className="text-xs text-text-secondary">{new Date(selected.createdAt).toLocaleDateString('ko-KR')}</span>
          </div>
          <h1 className="text-2xl font-bold text-brand-primary mb-2">{selected.title}</h1>
          {selected.asset && (
            <p className="text-sm text-text-secondary">
              자산: {selected.asset.name} ({selected.asset.type}) - {selected.asset.address}
            </p>
          )}
          {isUnified && (reportData as any)?.targetName && (
            <p className="text-xs text-text-secondary mt-1">
              진단 대상: {(reportData as any)?.targetName} ({(reportData as any)?.assetType})
            </p>
          )}
        </div>

        {/* Quick Stats Row */}
        {(summary?.totalItems !== undefined || summary?.passedItems !== undefined) && (
          <div className="grid grid-cols-5 gap-3">
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-text-primary">{summary?.totalItems || 0}</p>
              <p className="text-[10px] text-text-secondary">전체 항목</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-green-400">{summary?.passedItems || 0}</p>
              <p className="text-[10px] text-text-secondary">양호</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-red-400">{summary?.failedItems || 0}</p>
              <p className="text-[10px] text-text-secondary">취약</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-amber-400">{summary?.naItems || 0}</p>
              <p className="text-[10px] text-text-secondary">N/A</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-cyan-400">{summary?.complianceRate || score}%</p>
              <p className="text-[10px] text-text-secondary">준수율</p>
            </div>
          </div>
        )}

        {/* 종합 점수 + 취약점 분포 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="flex flex-col items-center justify-center py-8">
            <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">보안 점수</h3>
            <div
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center"
              style={{ border: `6px solid ${scoreColor}`, backgroundColor: `${scoreColor}10` }}
            >
              <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>{score}</span>
              <span className="text-xs text-text-secondary">/ 100</span>
            </div>
            <p className="mt-4 text-xs text-text-secondary">
              {score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'}
            </p>
            {isUnified && (
              <p className="mt-2 text-[10px] text-text-secondary">
                준수율: {summary?.complianceRate || score}%
              </p>
            )}
          </Card>

          <Card className="col-span-2">
            <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">취약점 분포</h3>
            {totalVulns > 0 ? (
              <div className="grid grid-cols-4 gap-4 mb-4">
                {severityData.map((d) => (
                  <div key={d.name} className="text-center p-3 rounded-lg" style={{ backgroundColor: `${d.color}10` }}>
                    <div className="text-2xl font-bold" style={{ color: d.color }}>{d.value}</div>
                    <span className="text-xs text-text-secondary">{d.name}</span>
                  </div>
                ))}
              </div>
            ) : isUnified && summary?.totalItems ? (
              <div className="text-center py-8 text-text-secondary">
                모든 항목이 양호합니다. (취약점 없음)
              </div>
            ) : (
              <div className="text-center py-8 text-text-secondary">취약점 데이터가 없습니다.</div>
            )}
            {/* 항목별 통계 */}
            {isUnified && summary?.totalItems && (
              <div className="border-t border-[--border-default] pt-3 mt-2">
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span>점검 항목: {summary?.totalItems}개</span>
                  <span>획득 점수: {summary?.passedItems || 0}/{summary?.totalItems || 0}</span>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* 차트 */}
        {pieData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">심각도별 분포</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">취약점 비교</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={severityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}

        {/* 점검 항목 상세 결과 (UnifiedReport) */}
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-[--border-default]">
                  {checkResults.map((item: any, idx: number) => {
                    const resultColor = item.result === 'PASS' ? 'text-green-400' : item.result === 'FAIL' ? 'text-red-400' : 'text-slate-400';
                    const bgColor = item.result === 'PASS' ? 'bg-green-900/20' : item.result === 'FAIL' ? 'bg-red-900/20' : 'bg-slate-900/20';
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ISMS-P 매핑 (UnifiedReport: 실제 매핑 데이터 사용) */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">ISMS-P 통제항목 매핑</h3>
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
                            m.result === '양호' ? 'text-green-400 bg-green-900/20' :
                            m.result === '취약' ? 'text-red-400 bg-red-900/20' :
                            'text-slate-400 bg-slate-900/20'
                          }`}>
                            {m.result}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] ${
                            m.impactLevel === 'High' ? 'text-red-400' :
                            m.impactLevel === 'Medium' ? 'text-amber-400' : 'text-blue-400'
                          }`}>
                            {m.impactLevel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-text-secondary mb-4">항목을 클릭하면 상세 매핑 정보를 확인할 수 있습니다.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[--bg-elevated] text-text-secondary">
                      <th className="px-4 py-2 text-left">통제영역</th>
                      <th className="px-4 py-2 text-center">코드</th>
                      <th className="px-4 py-2 text-center">적합</th>
                      <th className="px-4 py-2 text-center">부분적합</th>
                      <th className="px-4 py-2 text-center">미적합</th>
                      <th className="px-4 py-2 text-center">준수율</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {CONTROL_MAPPINGS.map((row) => {
                      const total = row.y + row.p + row.n;
                      const rate = total > 0 ? Math.round(((row.y + row.p * 0.5) / total) * 100) : 0;
                      return (
                        <tr
                          key={row.area}
                          className="hover:bg-[--bg-hover] cursor-pointer transition"
                          onClick={() => setSelectedControl(row)}
                        >
                          <td className="px-4 py-2 font-medium text-brand-accent hover:underline">{row.area}</td>
                          <td className="px-4 py-2 text-center font-mono text-brand-accent">{row.code}</td>
                          <td className="px-4 py-2 text-center text-green-600 font-bold">{row.y}</td>
                          <td className="px-4 py-2 text-center text-amber-500 font-bold">{row.p}</td>
                          <td className="px-4 py-2 text-center text-red-500 font-bold">{row.n}</td>
                          <td className="px-4 py-2 text-center">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-[--bg-elevated] rounded-full h-1.5">
                                <div className="h-1.5 rounded-full" style={{ width: `${rate}%`, backgroundColor: rate >= 80 ? '#22C55E' : rate >= 60 ? '#F59E0B' : '#EF4444' }} />
                              </div>
                              <span className="text-xs font-bold">{rate}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>

        {/* 총평 (Overall Assessment) */}
        {isUnified && (reportData as any)?.overallAssessment && (
          <Card>
            <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">총평</h3>
            <div className="p-4 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-xl">
              <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                {(reportData as any)?.overallAssessment}
              </p>
            </div>
            {(reportData as any)?.assessmentDate && (
              <p className="text-[10px] text-text-secondary mt-3 text-right">
                평가일: {(reportData as any)?.assessmentDate}
              </p>
            )}
          </Card>
        )}

        {/* 우선 조치 권고사항 (UnifiedReport: 실제 데이터 사용) */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">우선 조치 권고사항</h3>
          {isUnified && unifiedRemediations.length > 0 ? (
            <>
              <p className="text-xs text-text-secondary mb-4">
                취약 항목별 우선순위에 따라 정렬되었습니다. 항목을 클릭하면 상세 조치 방법을 확인할 수 있습니다.
              </p>
              <div className="space-y-3">
                {unifiedRemediations.map((item: any) => (
                  <div
                    key={item.priority}
                    className="flex items-start gap-3 p-3 border border-[--border-default] rounded-lg hover:bg-[--bg-hover] cursor-pointer transition"
                    onClick={() => setSelectedRemediation(item)}
                  >
                    <Badge level={item.severity as 'critical' | 'high' | 'medium' | 'low'}>
                      {item.severity === 'critical' ? '치명' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '보통' : '낮음'}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-text-secondary text-xs">#{item.priority}</span>
                        <span className="text-[10px] text-brand-accent font-mono">{item.checkItemCode}</span>
                        <p className="text-sm font-bold text-text-primary truncate">{item.checkItemName}</p>
                      </div>
                      <p className="text-xs text-text-secondary mt-1 line-clamp-2">{item.description}</p>
                      {item.category && (
                        <span className="text-[10px] text-slate-500 mt-1 inline-block">
                          카테고리: {item.category}
                        </span>
                      )}
                    </div>
                    <span className="text-brand-accent text-sm shrink-0">→</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-text-secondary mb-4">취약 항목을 클릭하면 상세 조치 방법을 확인할 수 있습니다.</p>
              <div className="space-y-3">
                {REMEDIATION_ITEMS.map((item) => (
                  <div
                    key={item.priority}
                    className="flex items-start gap-3 p-3 border border-[--border-default] rounded-lg hover:bg-[--bg-hover] cursor-pointer transition"
                    onClick={() => setSelectedRemediation(item)}
                  >
                    <Badge level={item.severity as 'critical' | 'high' | 'medium' | 'low'}>
                      {item.severity === 'critical' ? '치명' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '보통' : '낮음'}
                    </Badge>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-text-primary">
                        <span className="text-text-secondary mr-2">#{item.priority}</span>
                        {item.title}
                      </p>
                      <p className="text-xs text-text-secondary mt-1">{item.desc}</p>
                    </div>
                    <span className="text-brand-accent text-sm">→</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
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
            const scoreColor = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444';

            return (
              <Card
                key={r.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelected(r)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-lg flex flex-col items-center justify-center"
                      style={{ backgroundColor: `${scoreColor}15` }}
                    >
                      <span className="text-lg font-bold" style={{ color: scoreColor }}>{score}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge level={r.status === 'published' ? 'low' : 'medium'}>
                          {TYPE_LABELS[r.type] || r.type}
                        </Badge>
                        <h3 className="font-medium text-text-primary">{r.title}</h3>
                      </div>
                      {r.asset && (
                        <p className="text-xs text-text-secondary mt-1">
                          {r.asset.name} • {r.asset.address}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-text-secondary">v{r.version}</span>
                    <span className="text-xs text-text-secondary">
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

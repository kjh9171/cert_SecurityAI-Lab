'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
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
    impact: '치명적 - 공격자가 root 계정 무차별 대입 시 전체 시스템 장악 가능',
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
법정 보관 기간(6개월) 미준수
[위험도] 디스크 부족으로 서비스 장애 가능`,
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
    impact: '보통 - 디스크 부족 시 서비스 장애, 로그 유실 가능',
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

    const summary = reportData?.summary as Record<string, number> | undefined;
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
            <p className="text-sm text-neutral-textSecondary mb-6">{selectedControl.detail}</p>

            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{selectedControl.y}</div>
                <span className="text-xs text-neutral-textSecondary">적합</span>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-lg">
                <div className="text-2xl font-bold text-amber-600">{selectedControl.p}</div>
                <span className="text-xs text-neutral-textSecondary">부분적합</span>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{selectedControl.n}</div>
                <span className="text-xs text-neutral-textSecondary">미적합</span>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{rate}%</div>
                <span className="text-xs text-neutral-textSecondary">준수율</span>
              </div>
            </div>

            <h3 className="text-sm font-bold text-neutral-textPrimary mb-3">진단 내역</h3>
            <div className="space-y-2">
              {selectedControl.findings.map((finding, idx) => (
                <div key={idx} className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm">
                  <span className="text-brand-accent font-bold mr-2">#{idx + 1}</span>
                  {finding}
                </div>
              ))}
            </div>
          </Card>
        </div>
      );
    }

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
              <span className="text-neutral-textSecondary text-sm">우선순위 #{selectedRemediation.priority}</span>
              <h2 className="text-xl font-bold text-brand-primary">{selectedRemediation.title}</h2>
            </div>

            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm font-bold text-red-800 mb-1">영향도</p>
              <p className="text-sm text-red-700">{selectedRemediation.impact}</p>
            </div>

            <h3 className="text-sm font-bold text-neutral-textPrimary mb-3 flex items-center gap-2">
              <span className="text-red-500">📋</span> 진단 근거 로그
            </h3>
            <div className="bg-gray-950 text-green-400 p-4 rounded-lg font-mono text-xs whitespace-pre-wrap mb-6 overflow-x-auto">
              {selectedRemediation.evidenceLog}
            </div>

            <h3 className="text-sm font-bold text-neutral-textPrimary mb-3 flex items-center gap-2">
              <span className="text-green-500">✅</span> 조치 권고사항
            </h3>
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg text-sm whitespace-pre-wrap">
              {selectedRemediation.recommendation}
            </div>
          </Card>
        </div>
      );
    }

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
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <Badge level={selected.status === 'published' ? 'low' : selected.status === 'archived' ? 'neutral' : 'medium'}>
              {selected.status === 'published' ? '게시됨' : selected.status === 'archived' ? '아카이브' : '임시'}
            </Badge>
            <span className="text-xs text-neutral-textSecondary">v{selected.version}</span>
            <span className="text-xs text-neutral-textSecondary">|</span>
            <span className="text-xs text-neutral-textSecondary">{new Date(selected.createdAt).toLocaleDateString('ko-KR')}</span>
          </div>
          <h1 className="text-2xl font-bold text-brand-primary mb-2">{selected.title}</h1>
          {selected.asset && (
            <p className="text-sm text-neutral-textSecondary">
              자산: {selected.asset.name} ({selected.asset.type}) - {selected.asset.address}
            </p>
          )}
        </div>

        {/* 종합 점수 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="flex flex-col items-center justify-center py-8">
            <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">보안 점수</h3>
            <div
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center"
              style={{ border: `6px solid ${scoreColor}`, backgroundColor: `${scoreColor}10` }}
            >
              <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>{score}</span>
              <span className="text-xs text-neutral-textSecondary">/ 100</span>
            </div>
            <p className="mt-4 text-xs text-neutral-textSecondary">
              {score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'}
            </p>
          </Card>

          <Card className="col-span-2">
            <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">취약점 분포</h3>
            {totalVulns > 0 ? (
              <div className="grid grid-cols-4 gap-4">
                {severityData.map((d) => (
                  <div key={d.name} className="text-center p-3 rounded-lg" style={{ backgroundColor: `${d.color}10` }}>
                    <div className="text-2xl font-bold" style={{ color: d.color }}>{d.value}</div>
                    <span className="text-xs text-neutral-textSecondary">{d.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-neutral-textSecondary">취약점 데이터가 없습니다.</div>
            )}
          </Card>
        </div>

        {/* 차트 */}
        {pieData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">심각도별 분포</h3>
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
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">취약점 비교</h3>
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

        {/* ISMS-P 매핑 */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">ISMS-P 통제항목 매핑</h3>
          <p className="text-xs text-neutral-textSecondary mb-4">항목 이름이나 숫자를 클릭하면 상세 진단 내역을 확인할 수 있습니다.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 text-neutral-textSecondary">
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
                      className="hover:bg-gray-50/50 cursor-pointer transition"
                      onClick={() => setSelectedControl(row)}
                    >
                      <td className="px-4 py-2 font-medium text-brand-accent hover:underline">{row.area}</td>
                      <td className="px-4 py-2 text-center font-mono text-brand-accent">{row.code}</td>
                      <td className="px-4 py-2 text-center text-green-600 font-bold">{row.y}</td>
                      <td className="px-4 py-2 text-center text-amber-500 font-bold">{row.p}</td>
                      <td className="px-4 py-2 text-center text-red-500 font-bold">{row.n}</td>
                      <td className="px-4 py-2 text-center">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5">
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
        </Card>

        {/* 조치 권고사항 */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">우선 조치 권고사항</h3>
          <p className="text-xs text-neutral-textSecondary mb-4">취약 항목을 클릭하면 진단 근거 로그와 상세 권고내용을 확인할 수 있습니다.</p>
          <div className="space-y-3">
            {REMEDIATION_ITEMS.map((item) => (
              <div
                key={item.priority}
                className="flex items-start gap-3 p-3 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer transition"
                onClick={() => setSelectedRemediation(item)}
              >
                <Badge level={item.severity as 'critical' | 'high' | 'medium' | 'low'}>
                  {item.severity === 'critical' ? '치명' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '보통' : '낮음'}
                </Badge>
                <div className="flex-1">
                  <p className="text-sm font-bold text-neutral-textPrimary">
                    <span className="text-neutral-textSecondary mr-2">#{item.priority}</span>
                    {item.title}
                  </p>
                  <p className="text-xs text-neutral-textSecondary mt-1">{item.desc}</p>
                </div>
                <span className="text-brand-accent text-sm">→</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">보고서</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">AI 분석 결과를 기반으로 한 보안 진단 보고서입니다.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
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
                        <h3 className="font-medium text-neutral-textPrimary">{r.title}</h3>
                      </div>
                      {r.asset && (
                        <p className="text-xs text-neutral-textSecondary mt-1">
                          {r.asset.name} • {r.asset.address}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-neutral-textSecondary">v{r.version}</span>
                    <span className="text-xs text-neutral-textSecondary">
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
          <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">보고서가 없습니다</h3>
          <p className="text-sm text-neutral-textSecondary mb-6">서버진단 후 AI 분석을 실행하면 보고서가 자동 생성됩니다.</p>
          <Link href="/scan">
            <Button variant="primary">서버진단 하러가기</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}

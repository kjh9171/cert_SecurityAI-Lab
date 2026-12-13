'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { PlanUpgradePrompt } from '@/components/monetization/PlanUpgradePrompt';
import { useSession } from '@/lib/auth-client';
import toast from 'react-hot-toast';
import { VulnerabilityReportPanel } from '@/components/security/VulnerabilityReportPanel';

// ── Types ──────────────────────────────────────────────────────
interface TargetServer {
  id?: string;
  name: string;
  hostname: string;
  ip: string;
  os: string;
  note: string;
}

interface StatRow {
  importance: string;
  total: number;
  ok: number;
  nok: number;
}

interface DiskUsage {
  mount: string;
  usage: number;
}

interface ScanFindingData {
  title?: string;
  severity?: string;
  description?: string;
  desc?: string;
  impact?: string;
  evidence?: string;
  evidenceLog?: string;
  recommendation?: string;
  remediation?: string;
}

interface VulnerableItem {
  id: string;
  category: string;
  title: string;
  importance: string;
  score: number;
  status: string;
  code: string;
  _f: ScanFindingData;
}

interface SystemMetrics {
  osVersion: string;
  kernelVersion: string;
  uptime: string;
  cpuCores: number;
  cpuLoad: string;
  totalMemory: string;
  usedMemory: string;
  memoryUsagePercent: number;
  totalProcesses: number;
  runningServices: number;
  openServicePorts: number;
}

interface CheckItem {
  id: string;
  category: string;
  title: string;
  importance: string;
  score: number;
  status: string;
  code?: string;
}

interface Remediation {
  id: string;
  importance: string;
  category: string;
  title: string;
  desc: string;
  impact: string;
  evidenceLog: string;
  recommendation: string;
}

interface ReportState {
  title: string;
  startDate: string;
  endDate: string;
  officer: string;
  manager: string;
  director: string;
  stats: StatRow[];
  diskUsage: DiskUsage[];
  targets: TargetServer[];
  // Network traffic
  netInterfaces: { name: string; rx: string; tx: string }[];
  // System analysis metrics
  systemMetrics: SystemMetrics;
  // Checklists
  checkItems: CheckItem[];
  remediations: Remediation[];
  // Section content
  purpose: string;
  methodDescription: string;
  summaryText: string;
  opinion: string;
  opinionAutoSummary: string;
  opinionPriorityAction: string;
  // Global info
  company: string;
  department: string;
  issueDate: string;
  classification: string;
}

// ── Default Data (minimal – real data loaded from APIs) ────────
const DEFAULT_REMEDIATIONS: Remediation[] = [
  {
    id: '1', importance: '상', category: '계정 관리',
    title: '패스워드 최소 길이 제한 설정',
    desc: '/etc/pam.d/common-password 또는 /etc/security/pwquality.conf에서 패스워드 최소 길이가 8자 미만으로 설정되어 있어 무차별 대입 공격에 취약합니다.',
    impact: '높음 - 무차별 대입 공격을 통한 계정 탈취 위험 증가',
    evidenceLog: 'pam_pwquality.so minlen=4 (현재 4자)\n권장: minlen=8',
    recommendation: '1. /etc/pam.d/common-password 수정\n2. pam_pwquality.so minlen=8 설정\n3. /etc/login.defs PASS_MIN_LEN 8 설정\n4. 기존 사용자 패스워드 변경 유도',
  },
  {
    id: '2', importance: '상', category: '시스템 보안',
    title: 'SSH Root 접속 제한 설정',
    desc: '/etc/ssh/sshd_config에서 PermitRootLogin이 yes로 설정되어 있어 root 계정으로 직접 원격 접속이 가능합니다.',
    impact: '높음 - root 계정 무차별 대입 공격 성공 시 전체 시스템 장악 가능',
    evidenceLog: 'PermitRootLogin yes (현재 설정)\n권장: PermitRootLogin no',
    recommendation: '1. /etc/ssh/sshd_config 편집\n2. PermitRootLogin no 설정\n3. sshd 서비스 재시작\n4. sudo 권한을 가진 일반 계정 사용 유도',
  },
  {
    id: '3', importance: '중', category: '접근 제어',
    title: '일반 사용자의 su 명령 제한',
    desc: '일반 사용자에게 su 명령어 실행이 허용되어 있어 권한 상승 및 비인가 root 접근 가능성이 있습니다.',
    impact: '보통 - 권한 상승을 통한 중요 정보 접근 위험',
    evidenceLog: 'wheel 그룹 미적용\n/etc/pam.d/su: pam_wheel.so 설정 없음',
    recommendation: '1. wheel 그룹 생성\n2. /etc/pam.d/su에 pam_wheel.so 설정 추가\n3. su 권한이 필요한 사용자만 wheel 그룹에 추가',
  },
];

const DEFAULT_STATE: ReportState = {
  title: '서버 보안점검 결과 보고서',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  officer: '',
  manager: '',
  director: '',
  stats: [
    { importance: '상', total: 0, ok: 0, nok: 0 },
    { importance: '중', total: 0, ok: 0, nok: 0 },
    { importance: '하', total: 0, ok: 0, nok: 0 },
  ],
  diskUsage: [],
  targets: [],
  netInterfaces: [],
  systemMetrics: {
    osVersion: '',
    kernelVersion: '',
    uptime: '',
    cpuCores: 0,
    cpuLoad: '',
    totalMemory: '',
    usedMemory: '',
    memoryUsagePercent: 0,
    totalProcesses: 0,
    runningServices: 0,
    openServicePorts: 0,
  },
  checkItems: [],
  remediations: [],
  purpose: '본 보고서는 운영 중인 주요 시스템 서버들을 대상으로 내부 보안 가이드라인 및 주요 정보통신 기반시설 취약점 분석·평가 가이드를 적용하여 보안점검을 수행하였습니다. 이를 통해 발견된 취약점들의 기술적인 원인을 규명하고, 대책 수립을 유도함으로써 서비스의 연속성 및 신뢰성을 향상시키는 것을 목표로 합니다.',
  methodDescription: '보안 취약점 진단 도구 및 자체 개발 기술 진단 스크립트를 원격 또는 대상 서버 내 로컬로 실행하여 출력된 설정 파일, 서비스 포트, 파일 권한 등의 상태 정보 로그를 기초 원본 데이터로 수집하였습니다.',
  summaryText: '서버 주요 시스템에 대한 보안점검 결과, 전체 점검항목 중 위험도에 따른 취약점이 발견되었습니다.',
  opinion: '',
  opinionAutoSummary: '',
  opinionPriorityAction: '',
  company: '',
  department: '',
  issueDate: new Date().toISOString().slice(0, 10),
  classification: '대외비 (Confidential)',
};

const LS_KEY = 'certsec_diagnosis_report';

// ── 총평 자동 생성 템플릿 ─────────────────────────────────────
function generateOpinionTemplate(
  totalItems: number,
  passCount: number,
  failCount: number,
  passRate: number,
  highFail: number,
  mediumFail: number,
  lowFail: number,
) {
  const level = passRate >= 80 ? '안정적인' : passRate >= 60 ? '개선이 필요한' : '위험한';
  const summary = `본 서버 보안점검 결과, 전체 ${totalItems}개 점검 항목 중 ${passCount}개 항목이 양호, ${failCount}개 항목이 취약으로 나타났습니다. 종합 양호율은 ${passRate}%로 ${level} 상태입니다.`;
  const priorityAction = failCount > 0
    ? `상위 위험도(상 ${highFail}건, 중 ${mediumFail}건, 하 ${lowFail}건) 항목에 대해 1차적인 긴급 조치를 진행하고, 중위험 항목은 단계별 개선 계획을 수립하여 이행하시기 바랍니다. 조치 완료 후 재진단을 통해 개선 여부를 확인해야 합니다.`
    : '모든 항목이 양호 상태입니다. 현재 보안 수준을 유지하기 위해 지속적인 모니터링과 정기 점검을 권장합니다.';
  const full = `${summary}

${priorityAction}

[세부 권고사항]
${failCount > 0 ? `${highFail > 0 ? `• 상(High) 위험 ${highFail}건: 즉시 조치 필요 - 시스템 장악 및 중요 데이터 유출 위험이 있으므로 24시간 이내 패치 및 설정 변경을 권장합니다.` : ''}
${mediumFail > 0 ? `• 중(Medium) 위험 ${mediumFail}건: 단기 계획 수립 필요 - 제한적인 보안 영향을 미치므로 1주일 이내 개선 계획을 수립하여 이행하세요.` : ''}
${lowFail > 0 ? `• 하(Low) 위험 ${lowFail}건: 중장기 개선 필요 - 보안 수준 저하를 방지하기 위해 정기 점검 시 개선을 권장합니다.` : ''}` : '• 현재 보안 상태를 유지하기 위해 지속적인 모니터링과 정기 진단을 권장합니다.'}

향후 정기적인 보안 점검(분기 1회 권장)을 통해 취약점을 지속적으로 관리하고, 발견된 취약점에 대한 신속한 조치 이행이 필요합니다.`;

  return { summary, priorityAction, full };
}

// ── Component ──────────────────────────────────────────────────
export default function ReportsPage() {
  const { data: session } = useSession();
  const printRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<ReportState>(DEFAULT_STATE);
  const [filterImportance, setFilterImportance] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loaded, setLoaded] = useState(false);

  const [savingToDB, setSavingToDB] = useState(false);
  const [gapSummary, setGapSummary] = useState<{ complianceRate: number; total: number; compliant: number; partial: number; nonCompliant: number } | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const COMPANY_FALLBACK = '정보보안 점검 기관';

  // ── Report List View State ───────────────────────────────────
  const [, setViewMode] = useState<'editor' | 'list'>('editor');
  const [, setReportsList] = useState<Array<{
    id: string;
    title: string;
    type: string;
    status: string;
    assetId: string | null;
    assetName: string | null;
    assetAddress: string | null;
    createdAt: string;
    updatedAt: string;
  }>>([]);
  const [, setReportsListLoading] = useState(false);

  // ── Load from localStorage / API ───────────────────────────
  const loadSavedReportById = async (id: string) => {
    try {
      const res = await fetch(`/api/reports?id=${id}&includeDetails=true`);
      if (res.ok) {
        const detail = await res.json();
        const saved = detail.report?.parsedContent;
        if (saved && typeof saved === 'object') {
          // 상세내역 세팅
          setData(prev => ({
            ...prev,
            ...saved,
            title: detail.report?.title || saved.title || prev.title,
          }));
        }
      }
    } catch (e) {
      console.error('Failed to load report by id:', e);
    }
  };

  const loadReportsList = async () => {
    setReportsListLoading(true);
    try {
      const res = await fetch('/api/reports?includeDetails=false');
      if (res.ok) {
        const result = await res.json();
        const reports = result.reports || [];
        const reportsWithAssets = await Promise.all(reports.map(async (r: {
          id: string;
          title: string;
          type: string;
          status: string;
          assetId: string | null;
          createdAt: string;
          updatedAt: string;
          asset?: { name?: string | null; address?: string | null } | null;
        }) => {
          const { asset, ...rest } = r;
          const assetName = asset?.name || null;
          const assetAddress = asset?.address || null;
          return { ...rest, assetName, assetAddress };
        }));
        setReportsList(reportsWithAssets);
      }
    } catch (e) {
      console.error('Failed to load reports list:', e);
    } finally {
      setReportsListLoading(false);
    }
  };

  useEffect(() => {
    const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlReportId = searchParams?.get('id');
    const isNewReport = searchParams?.get('new') === 'true';

    if (!urlReportId && !isNewReport) {
      setViewMode('list');
      loadReportsList();
    } else {
      setViewMode('editor');
    }

    const saved = localStorage.getItem(LS_KEY);
    if (saved && !isNewReport) {
      try {
        const parsed = JSON.parse(saved);
        setData(prev => ({ ...prev, ...parsed }));
      } catch { /* fall through */ }
    }
    
    if (urlReportId) {
      loadSavedReportById(urlReportId);
    } else if (isNewReport) {
    } else {
      loadScanData();
      loadLatestSavedReport();
    }
    loadGapData();
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount; loaders are recreated each render
  }, []);

  // KISA 체크리스트 표준 카테고리 매핑 테이블
  const KISA_CATEGORIES: Record<string, string> = {
    '1.1': '계정 관리',
    '1.2': '계정 관리',
    '1.3': '계정 관리',
    '1.4': '파일 및 디렉터리 관리',
    '1.5': '파일 및 디렉터리 관리',
    '1.6': '파일 및 디렉터리 관리',
    '1.7': '파일 및 디렉터리 관리',
    '1.8': '계정 관리',
    '1.9': '계정 관리',
    '1.10': '계정 관리',
    '2.1': '파일 및 디렉터리 관리',
    '2.2': '서비스 관리',
    '2.3': '서비스 관리',
    '2.4': '서비스 관리',
    '2.5': '서비스 관리',
    '2.6': '서비스 관리',
    '2.7': '서비스 관리',
    '3.1': '파일 및 디렉터리 관리',
    '3.2': '파일 및 디렉터리 관리',
    '3.3': '파일 및 디렉터리 관리',
    '3.4': '파일 및 디렉터리 관리',
    '3.5': '파일 및 디렉터리 관리',
    '3.6': '파일 및 디렉터리 관리',
    '4.1': '파일 및 디렉터리 관리',
    '4.2': '서비스 관리',
    '4.3': '서비스 관리',
    '4.4': '서비스 관리',
    '5.1': '패치 및 로그 관리',
    '5.2': '패치 및 로그 관리',
    '5.3': '패치 및 로그 관리',
  };

  // ── KISA 체크리스트 카테고리 매핑 (번호 기반 자동 분류) ──
  const getKisaCategory = (checkId: string): string => {
    const cleanId = checkId.replace(/\[|\]/g, '').trim();
    if (KISA_CATEGORIES[cleanId]) {
      return KISA_CATEGORIES[cleanId];
    }
    const parts = cleanId.split('.');
    const major = parseInt(parts[0], 10);
    if (major === 1) return '계정 관리';
    if (major === 2) return '서비스 관리';
    if (major === 3) return '파일 및 디렉터리 관리';
    if (major === 4) return '서비스 관리';
    if (major === 5) return '패치 및 로그 관리';
    return '기타';
  };

  // KISA 체크리스트 항목명 표준 매핑
  const KISA_CHECK_NAMES: Record<string, string> = {
    '1.1': 'root 이외의 UID가 0인 계정 존재 여부',
    '1.2': '패스워드 복잡성 설정',
    '1.3': '계정 잠금 임계값 설정',
    '1.4': '패스워드 파일 보호',
    '1.5': '/etc/passwd 파일 소유자 및 권한 설정',
    '1.6': '/etc/shadow 파일 소유자 및 권한 설정',
    '1.7': '/etc/hosts 파일 소유자 및 권한 설정',
    '1.8': '패스워드 최소 길이 설정',
    '1.9': '패스워드 최대 사용 기간 설정',
    '1.10': '패스워드 복잡도 만족 여부',
    '2.1': 'su 명령어 접근 제한',
    '2.2': 'telnet 서비스 제한',
    '2.3': 'FTP 서비스 접근 제한',
    '2.4': 'FTP 익명 접속 허용 여부',
    '2.5': '세션 타임아웃 설정',
    '2.6': 'r 서비스 비활성화',
    '2.7': 'NFS 서비스 제한',
    '3.1': 'cron 관련 파일 권한 설정',
    '3.2': 'PATH 환경변수 설정',
    '3.3': 'umask 설정',
    '3.4': '/etc/hosts 파일 권한 설정',
    '3.5': '/etc/inetd.conf 파일 권한 설정',
    '3.6': '/etc/hosts.equiv 파일 권한 설정',
    '4.1': '/etc/services 파일 권한 설정',
    '4.2': '불필요한 서비스 제한',
    '4.3': '배너 정보 숨기기',
    '4.4': 'SNMP Community String 설정',
    '5.1': '시스템 로그 설정',
    '5.2': '인증 로그 설정',
    '5.3': '적절한 패치 적용 여부',
  };

  const loadScanData = async () => {
    // ── 1. Load user profile (name, company) ──
    try {
      const [profileRes, assetsRes, scanRes] = await Promise.all([
        fetch('/api/users/me'),
        fetch('/api/assets'),
        fetch('/api/scan'),
      ]);

      // ── Load user profile ──
      if (profileRes.ok) {
        const profile = await profileRes.json();
        setData(prev => ({
          ...prev,
          officer: profile.user?.name || prev.officer,
          manager: profile.user?.name || prev.manager,
          company: profile.user?.company || prev.company,
        }));
      }

      // ── Load registered assets as target servers ──
      if (assetsRes.ok) {
        const assetsData = await assetsRes.json();
        const assets = assetsData.assets || [];
        if (assets.length > 0) {
          const targets: TargetServer[] = assets.map((a: { id?: string; name: string; address?: string; ipAddresses?: string[]; os?: string; description?: string; location?: string }) => ({
            id: a.id,
            name: a.name,
            hostname: a.name,
            ip: a.address || (a.ipAddresses?.length ? a.ipAddresses.join(', ') : ''),
            os: a.os || '',
            note: a.description || a.location || '',
          }));
          setData(prev => ({ ...prev, targets }));
        }
      }

      // ── PRIMARY: load scan upload data (ScanUpload) as single source of truth ──
      if (scanRes.ok) {
        const scanData = await scanRes.json();
        const scans = scanData.scans || [];
        if (scans.length > 0) {
          const latest = scans[0];
          const findings = latest.findings || [];

          // ── 취약 항목 → KISA 카테고리 기반으로 checkItems 생성 ──
          const vulnerableItems: VulnerableItem[] = findings.map((f: ScanFindingData, i: number) => {
            // "[1.3]" 형식에서 KISA 코드 추출
            const codeMatch = (f.title || '').match(/\[([^\]]+)\]/);
            const checkId = codeMatch ? codeMatch[1] : String(i + 1);
            const category = getKisaCategory(checkId);
            // KISA 표준 항목명 우선 사용, 없으면 findings title 사용
            const checkName = KISA_CHECK_NAMES[checkId] || (f.title || '').replace(/\[[^\]]+\]\s*/, '') || f.title || `취약점 항목 ${i + 1}`;
            const imp = f.severity === 'critical' || f.severity === 'high' ? '상' : f.severity === 'medium' ? '중' : '하';
            return { id: checkId, category, title: checkName, importance: imp, score: 0, status: '취약', code: checkId, _f: f };
          });

          // ── 양호 항목 생성: KISA 표준 항목 중 취약 목록에 없는 항목 ──
          // Scoring: 양호(상)=3점, 양호(중)=2점, 양호(하)=1점, 취약=0점
          const vulnIds = new Set(vulnerableItems.map((v) => v.id));
          const passItems: CheckItem[] = [];
          for (const [code, name] of Object.entries(KISA_CHECK_NAMES)) {
            if (!vulnIds.has(code)) {
              const imp: '상' | '중' | '하' = code.startsWith('1.') || (code.startsWith('2.') && parseInt(code.split('.')[1]) <= 5) ? '상' : code.startsWith('5.') ? '하' : '중';
              const passScore = imp === '상' ? 3 : imp === '중' ? 2 : 1;
              passItems.push({ id: code, category: getKisaCategory(code), title: name, importance: imp, score: passScore, status: '양호', code });
            }
          }

          // ── 전체 checkItems: 코드 번호 기준 정렬 ──
          const allItems: CheckItem[] = [
            ...vulnerableItems.map((v) => ({ id: v.id, category: v.category, title: v.title, importance: v.importance, score: v.score, status: v.status, code: v.code })),
            ...passItems,
          ].sort((a, b) => {
            const [aMaj, aMin = '0'] = a.id.split('.');
            const [bMaj, bMin = '0'] = b.id.split('.');
            const majDiff = parseInt(aMaj) - parseInt(bMaj);
            return majDiff !== 0 ? majDiff : parseInt(aMin) - parseInt(bMin);
          });

          // ── 통계 재계산 (양호/취약 모두 포함) ──
          const countBy = (items: CheckItem[], imp: string, status: string) =>
            items.filter(i => i.importance === imp && i.status === status).length;

          const stats: StatRow[] = [
            { importance: '상', total: countBy(allItems, '상', '취약') + countBy(allItems, '상', '양호'), ok: countBy(allItems, '상', '양호'), nok: countBy(allItems, '상', '취약') },
            { importance: '중', total: countBy(allItems, '중', '취약') + countBy(allItems, '중', '양호'), ok: countBy(allItems, '중', '양호'), nok: countBy(allItems, '중', '취약') },
            { importance: '하', total: countBy(allItems, '하', '취약') + countBy(allItems, '하', '양호'), ok: countBy(allItems, '하', '양호'), nok: countBy(allItems, '하', '취약') },
          ];

          // ── 조치 가이드(remediations) 생성 ──
          const remediations: Remediation[] = vulnerableItems.map((v, i) => ({
            id: String(i + 1),
            importance: v.importance,
            category: v.category,
            title: v.title,
            desc: v._f.description || v._f.desc || `${v.title} 항목의 보안 설정이 기준에 미흡합니다.`,
            impact: v._f.impact || (v.importance === '상' ? '높음 - 시스템 보안에 중대한 영향' : v.importance === '중' ? '보통 - 제한적 보안 영향' : '낮음 - 장기적 보안 수준 저하'),
            evidenceLog: v._f.evidence || v._f.evidenceLog || '',
            recommendation: v._f.recommendation || v._f.remediation || `${v.title} 항목의 보안 설정을 점검 기준에 맞게 수정하세요.`,
          }));

          // ── 시스템 분석 지표 자동 생성 ──
          const totalPassCount = allItems.filter(i => i.status === '양호').length;
          const totalFailCount = allItems.filter(i => i.status === '취약').length;
          const passRatePct = allItems.length > 0 ? Math.round((totalPassCount / allItems.length) * 100) : 0;

          // 자동 생성된 총평 템플릿
          const genOpinion = generateOpinionTemplate(
            allItems.length, totalPassCount, totalFailCount, passRatePct,
            stats.find(s => s.importance === '상')?.nok || 0,
            stats.find(s => s.importance === '중')?.nok || 0,
            stats.find(s => s.importance === '하')?.nok || 0,
          );

          setData(prev => ({
            ...prev,
            stats,
            checkItems: allItems.length > 0 ? allItems : prev.checkItems,
            remediations: remediations.length > 0 ? remediations : DEFAULT_REMEDIATIONS,
            title: latest.originalName
              ? `${latest.originalName} 보안점검 결과 보고서`
              : prev.title,
            opinion: prev.opinion || genOpinion.full,
            opinionAutoSummary: prev.opinionAutoSummary || genOpinion.summary,
            opinionPriorityAction: prev.opinionPriorityAction || genOpinion.priorityAction,
          }));

          // ScanUpload data loaded successfully — skip diagnostics fallback
          return;
        }
      }
    } catch { /* ignore */ }

    // ── FALLBACK: Load diagnostic data (when no ScanUpload exists) ──
    try {
      const diagRes = await fetch('/api/diagnostics');
      if (diagRes.ok) {
        const diagData = await diagRes.json();
        const diags = diagData.diagnostics || [];
        if (diags.length > 0) {
          const latest = diags[0];
          const detailRes = await fetch(`/api/diagnostics?id=${latest.id}`);
          if (detailRes.ok) {
            const detail = await detailRes.json();
            const diagnostic = detail.diagnostic;
            const unifiedReport = detail.unifiedReport;

            if (unifiedReport?.checkResults?.length > 0) {
              const items: CheckItem[] = unifiedReport.checkResults.map((cr: { severity?: string; result?: string; code?: string; category?: string; checkName?: string; title?: string }, i: number) => {
                const imp = cr.severity === 'CRITICAL' || cr.severity === 'HIGH' ? '상' : cr.severity === 'MEDIUM' ? '중' : '하';
                const isPass = cr.result === 'PASS';
                const sc = isPass ? (imp === '상' ? 3 : imp === '중' ? 2 : 1) : 0;
                return {
                  id: cr.code || `${i + 1}`,
                  category: cr.category || '기타',
                  title: cr.checkName || cr.title || `점검 항목 ${i + 1}`,
                  importance: imp,
                  score: sc,
                  status: isPass ? '양호' : '취약',
                  code: cr.code || '',
                };
              });
              if (items.length > 0) setData(prev => ({ ...prev, checkItems: items }));
            }

            if (unifiedReport?.severityCounts) {
              const sc = unifiedReport.severityCounts;
              const stats: StatRow[] = [
                { importance: '상', total: (sc.critical || 0) + (sc.high || 0), ok: 0, nok: (sc.critical || 0) + (sc.high || 0) },
                { importance: '중', total: sc.medium || 0, ok: 0, nok: sc.medium || 0 },
                { importance: '하', total: sc.low || 0, ok: 0, nok: sc.low || 0 },
              ];
              setData(prev => ({ ...prev, stats }));
            }

            const vulns = diagnostic?.vulnerabilities || [];
            if (Array.isArray(vulns) && vulns.length > 0) {
              const rems: Remediation[] = vulns.map((v: { severity?: string; category?: string; title?: string; name?: string; description?: string; desc?: string; impact?: string; evidenceLog?: string; recommendation?: string; remediation?: string }, i: number) => ({
                id: `${i + 1}`,
                importance: v.severity === 'critical' || v.severity === 'high' ? '상' : v.severity === 'medium' ? '중' : '하',
                category: v.category || '기타',
                title: v.title || v.name || `취약점 항목 ${i + 1}`,
                desc: v.description || v.desc || '',
                impact: v.impact || '',
                evidenceLog: v.evidenceLog || '',
                recommendation: v.recommendation || v.remediation || '',
              }));
              if (rems.length > 0) setData(prev => ({ ...prev, remediations: rems }));
            }
          }
        }
      }
    } catch { /* ignore */ }
  };

  // ── Gap 분석 데이터 불러오기 ─────────────────────────────
  const loadGapData = async () => {
    try {
      const res = await fetch('/api/gap/summary?year=2026');
      if (res.ok) {
        const gapData = await res.json();
        if (gapData.summary) {
          setGapSummary({
            complianceRate: gapData.summary.complianceRate || 0,
            total: gapData.summary.total || 0,
            compliant: gapData.summary.compliant || 0,
            partial: gapData.summary.partial || 0,
            nonCompliant: gapData.summary.nonCompliant || 0,
          });
        }
      }
    } catch { /* ignore */ }
  };

  // ── 자동 저장 (debounced 1s) ─────────────────────────────────
  const saveReportToDB = async () => {
    setSavingToDB(true);
    try {
      const reportContent = JSON.stringify(data);
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: data.title,
          type: 'security_audit',
          content: reportContent,
          status: 'draft',
        }),
      });
      if (res.ok) {
        setLastSavedAt(new Date());
      } else {
        toast.error('자동 저장 실패');
      }
    } catch {
      toast.error('서버 연결 실패');
    }
    setSavingToDB(false);
  };

  // ── 가장 최근 저장된 보고서 자동 불러오기 ───────────────────
  // Text-only fields safe to merge from saved drafts.
  // Data-derived fields (targets, checkItems, remediations, diskUsage, netInterfaces, stats)
  // are ALWAYS reloaded from /api/assets and /api/scan to prevent stale phantom entries
  // (e.g., assets that no longer exist in DB).
  const TEXT_ONLY_KEYS: (keyof ReportState)[] = [
    'title', 'startDate', 'endDate',
    'officer', 'manager', 'director',
    'purpose', 'methodDescription', 'summaryText', 'opinion',
    'company', 'department', 'issueDate', 'classification',
  ];
  const loadLatestSavedReport = async () => {
    try {
      const res = await fetch('/api/reports?type=security_audit&limit=1');
      if (res.ok) {
        const result = await res.json();
        const latest = (result.reports || [])[0];
        if (latest?.id) {
          const detailRes = await fetch(`/api/reports?id=${latest.id}&includeDetails=true`);
          if (detailRes.ok) {
            const detail = await detailRes.json();
            const saved = detail.report?.parsedContent;
            if (saved && typeof saved === 'object') {
              const textOnly: Partial<ReportState> = {};
              for (const key of TEXT_ONLY_KEYS) {
                if (saved[key] !== undefined && saved[key] !== null) {
                  (textOnly as unknown as Record<string, unknown>)[key] = saved[key];
                }
              }
              if (Object.keys(textOnly).length > 0) {
                setData(prev => ({ ...prev, ...textOnly }));
              }
            }
          }
        }
      }
    } catch { /* ignore */ }
  };

  // ── 로컬 Persistence ──────────────────────────────────────
  const saveState = useCallback(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    if (loaded) saveState();
  }, [data, loaded, saveState]);

  // ── 자동 저장 트리거 (debounced 1.2s, 초기 로드 후부터) ─────
  useEffect(() => {
    if (!loaded) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      saveReportToDB();
    }, 1200);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, loaded]);

  // ── Derived Values ─────────────────────────────────────────
  const allFiltered = data.checkItems.filter(item => {
    if (filterImportance !== 'all' && item.importance !== filterImportance) return false;
    if (filterStatus !== 'all' && item.status !== filterStatus) return false;
    return true;
  });

  const totalFailed = data.checkItems.filter(i => i.status === '취약').length;
  const totalPass = data.checkItems.filter(i => i.status === '양호').length;
  const passRate = data.checkItems.length > 0
    ? Math.round((totalPass / data.checkItems.length) * 100)
    : 0;

  // ── Handlers ───────────────────────────────────────────────
  const updateData = <K extends keyof ReportState>(key: K, value: ReportState[K]) => {
    setData(prev => ({ ...prev, [key]: value }));
  };

  const updateStats = (index: number, field: keyof StatRow, value: number) => {
    setData(prev => ({
      ...prev,
      stats: prev.stats.map((s, i) => i === index ? { ...s, [field]: value } : s),
    }));
  };

  const updateDisk = (index: number, usage: number) => {
    setData(prev => ({
      ...prev,
      diskUsage: prev.diskUsage.map((d, i) => i === index ? { ...d, usage: Math.max(0, Math.min(100, usage)) } : d),
    }));
  };

  const updateTarget = (index: number, field: keyof TargetServer, value: string) => {
    setData(prev => ({
      ...prev,
      targets: prev.targets.map((t, i) => i === index ? { ...t, [field]: value } : t),
    }));
  };

  // Save a single target's changes back to /api/assets (PATCH for existing, POST for new)
  const saveTargetToServer = async (target: TargetServer) => {
    try {
      const body: Record<string, unknown> = {
        name: target.name,
        type: 'SERVER',
        address: target.ip,
        os: target.os || null,
        description: target.note || null,
        location: null,
      };
      if (target.id) {
        // Update existing asset
        body.id = target.id;
        const res = await fetch('/api/assets', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.message || '저장 실패');
        }
      } else {
        // Create new asset
        const res = await fetch('/api/assets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.message || '저장 실패');
        }
        const result = await res.json();
        // Update local state with the new server-assigned id
        setData(prev => ({
          ...prev,
          targets: prev.targets.map(t =>
            t.name === target.name && !t.id ? { ...t, id: result.asset?.id } : t
          ),
        }));
      }
      return true;
    } catch (e) {
      alert('서버 정보 저장 실패: ' + (e instanceof Error ? e.message : '알 수 없는 오류'));
      return false;
    }
  };

  // Save ALL targets to /api/assets
  const saveAllTargets = async () => {
    for (const target of data.targets) {
      await saveTargetToServer(target);
    }
    alert('✅ 모든 서버 정보가 저장되었습니다.');
  };

  // Add a new target server (local only — save to persist)
  const addTarget = () => {
    setData(prev => ({
      ...prev,
      targets: [...prev.targets, { name: '신규서버', hostname: '신규서버', ip: '', os: '', note: '' }],
    }));
  };

  // Remove target from local state (and from server if it has an id)
  const removeTarget = async (index: number) => {
    const target = data.targets[index];
    let deleteWarning: string | null = null;
    if (target.id) {
      if (!confirm(`서버 "${target.name}"를 삭제하시겠습니까?`)) return;
      try {
        const res = await fetch(`/api/assets?id=${target.id}`, { method: 'DELETE' });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || err.error || '삭제 실패');
        }
      } catch (e) {
        // Stale IDs (e.g., from deleted assets) cause the API to 500.
        // Fall through to local removal so the user isn't stuck.
        deleteWarning = '서버 삭제 실패 (DB에 없는 자산일 수 있음): ' + (e instanceof Error ? e.message : '알 수 없는 오류');
      }
    }
    setData(prev => ({
      ...prev,
      targets: prev.targets.filter((_, i) => i !== index),
    }));
    if (deleteWarning) alert(deleteWarning);
  };

  const handlePrint = () => {
    setTimeout(() => window.print(), 100);
  };

  const [pdfExporting, setPdfExporting] = useState(false);
  const handlePdfDownload = async () => {
    if (!printRef.current || pdfExporting) return;
    setPdfExporting(true);
    try {
      const { exportElementToPdf } = await import('@/lib/pdf-export');
      const targetName = data.targets[0]?.name || data.title || '보안점검결과보고서';
      const safeName = targetName.replace(/[\\/:*?"<>|]/g, '_');
      await exportElementToPdf(printRef.current, `${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('PDF가 다운로드되었습니다.');
    } catch {
      toast.error('PDF 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setPdfExporting(false);
    }
  };

  const handleReset = () => {
    if (confirm('모든 수정 내용이 초기 진단 데이터로 되돌아갑니다. 초기화하시겠습니까?')) {
      localStorage.removeItem(LS_KEY);
      setData(DEFAULT_STATE);
      setLastSavedAt(null);
      loadScanData();
    }
  };

  // ── Importance / status style helpers ──────────────────────
  const impStyle = (imp: string) => {
    switch (imp) {
      case '상': return 'text-red-600 font-bold';
      case '중': return 'text-amber-500 font-bold';
      case '하': return 'text-yellow-600 font-bold';
      default: return 'text-slate-600';
    }
  };

  const statusBadge = (status: string) => {
    if (status === '취약') return 'bg-red-100 text-red-800 border-red-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const diskColor = (usage: number) => {
    if (usage >= 80) return 'bg-red-500';
    if (usage >= 60) return 'bg-amber-500';
    if (usage >= 30) return 'bg-slate-500';
    return 'bg-emerald-500';
  };

  const formatDate = (d: string) => {
    if (!d) return '';
    const parts = d.split('-');
    if (parts.length === 3) return `${parts[0]}.${parts[1]}.${parts[2]}`;
    return d;
  };

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen">
      {session?.user?.plan === 'FREE' && (
        <div className="max-w-6xl mx-auto px-4 pt-4">
          <PlanUpgradePrompt feature="PDF 보고서 서비스 및 통합 보고서 편집" planNeeded="PRO" />
        </div>
      )}
      {/* ── Sticky Header ── */}
      <div className="sticky top-0 z-50 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="border border-[#d1d5db] p-1.5 text-[#666666]">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          </div>
          <div>
            <h1 className="text-[13px] font-medium leading-tight text-[#3a3a3a]">서버 보안점검 결과 보고서</h1>
            <p className="font-mono text-[12px] text-[#929292]">값을 바꾸면 실시간으로 우측에 반영됩니다</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-[12px] text-[#929292] flex items-center gap-1.5 px-2">
            {savingToDB ? (
              <><span className="h-1.5 w-1.5 bg-amber-400/80" /> 저장 중…</>
            ) : lastSavedAt ? (
              <><span className="h-1.5 w-1.5 bg-emerald-400/80" /> 자동 저장됨 · {lastSavedAt.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</>
            ) : (
              <><span className="h-1.5 w-1.5 bg-[#dcdcdc]" /> 자동 저장 대기</>
            )}
          </span>
          <button onClick={handlePrint}
            className="flex items-center gap-1.5 border border-[#10b981] bg-[#10b981] px-3 py-1.5 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981]">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            인쇄 / PDF 저장
          </button>
          <button onClick={handlePdfDownload} disabled={pdfExporting}
            className="flex items-center gap-1.5 border border-[#d1d5db] px-3 py-1.5 text-[12px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981] hover:text-[#10b981] disabled:opacity-40">
            {pdfExporting ? (
              <><span className="w-3 h-3 border-2 border-[#b0b0b0] border-t-white rounded-full animate-spin inline-block" /> 생성 중…</>
            ) : (
              <><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2M7 9l5-5 5 5" /></svg> PDF 다운로드</>
            )}
          </button>
          <button onClick={handleReset} className="border border-[#dc2626]/30 px-2 py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#dc2626]/80 transition-colors duration-300 hover:border-[#dc2626] hover:text-[#dc2626]" title="초기화">
            <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            초기화
          </button>
        </div>
      </div>

      <div className="no-print px-4 pt-4">
        <VulnerabilityReportPanel />
      </div>

      <div className="flex w-full flex-col lg:flex-row">
        {/* ── Sidebar Editor ── */}
        <aside className="w-full flex-shrink-0 overflow-y-auto border-r border-[#e2e8f0] bg-[#f8fafc] p-5 text-[#1a1a1a] no-print lg:sticky lg:top-14 lg:max-h-screen lg:w-[400px]">
          <div className="space-y-6">
            {/* ── 1. Basic Info ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">1. 기본정보 편집</h3>
              <div className="space-y-2.5">
                <div>
                  <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">보고서 제목</label>
                  <input type="text" value={data.title}
                    onChange={e => updateData('title', e.target.value)}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">시작일</label>
                    <input type="date" value={data.startDate}
                      onChange={e => updateData('startDate', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">종료일</label>
                    <input type="date" value={data.endDate}
                      onChange={e => updateData('endDate', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">담당자</label>
                    <input type="text" value={data.officer}
                      onChange={e => updateData('officer', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">관리자</label>
                    <input type="text" value={data.manager}
                      onChange={e => updateData('manager', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">책임자</label>
                    <input type="text" value={data.director}
                      onChange={e => updateData('director', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
              </div>
            </section>

            {/* ── 2. Risk Statistics ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">2. 위험도 통계 편집</h3>
              <div className="space-y-1.5">
                <div className="grid grid-cols-6 gap-1 text-center text-[12px]">
                  <div></div>
                  <div className="col-span-2 font-medium text-[#666666]">전체</div>
                  <div className="col-span-1 font-medium text-[#666666]">양호</div>
                  <div className="col-span-2 font-medium text-[#dc2626]/80">취약</div>
                </div>
                {data.stats.map((s, i) => (
                  <div key={s.importance} className="grid grid-cols-6 gap-1 items-center">
                    <span className="font-mono text-[12px] text-[#737373]">{s.importance}</span>
                    <div className="col-span-2">
                      <input type="number" value={s.total}
                        onChange={e => updateStats(i, 'total', Number(e.target.value))}
                        className="w-full border border-[#e2e8f0] bg-transparent p-1 text-center text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                    </div>
                    <div className="col-span-1">
                      <input type="number" value={s.ok}
                        onChange={e => updateStats(i, 'ok', Number(e.target.value))}
                        className="w-full border border-[#e2e8f0] bg-transparent p-1 text-center text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                    </div>
                    <div className="col-span-2">
                      <input type="number" value={s.nok}
                        onChange={e => updateStats(i, 'nok', Number(e.target.value))}
                        className="w-full border border-[#e2e8f0] bg-transparent p-1 text-center text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ── 3. Disk Usage ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">3. 디스크 사용률 (%)</h3>
              <div className="space-y-2">
                {data.diskUsage.map((d, i) => (
                  <div key={d.mount}>
                    <div className="flex justify-between items-center mb-0.5">
                      <input type="text" value={d.mount}
                        onChange={e => { const upd = [...data.diskUsage]; upd[i] = { ...upd[i], mount: e.target.value }; setData(p => ({ ...p, diskUsage: upd })); }}
                        className="w-24 border border-[#e2e8f0] bg-transparent px-1.5 py-0.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                      <div className="flex items-center gap-1">
                        <input type="number" min={0} max={100} value={d.usage}
                          onChange={e => updateDisk(i, Number(e.target.value))}
                          className="w-14 border border-[#e2e8f0] bg-transparent p-0.5 text-center text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                        <button onClick={() => setData(p => ({ ...p, diskUsage: p.diskUsage.filter((_, j) => j !== i) }))}
                          className="p-0.5 text-[12px] text-[#dc2626]/70 hover:text-[#dc2626]" title="삭제">&times;</button>
                      </div>
                    </div>
                    <div className="h-1 w-full bg-[#f0f0f0]">
                      <div className={`${diskColor(d.usage)} h-1 transition-all`} style={{ width: `${d.usage}%` }}></div>
                    </div>
                  </div>
                ))}
                <button onClick={() => setData(p => ({ ...p, diskUsage: [...p.diskUsage, { mount: '/new', usage: 0 }] }))}
                  className="mt-1 flex items-center gap-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#7d7d7d] hover:text-[#10b981]">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  마운트 추가
                </button>
              </div>
            </section>

            {/* ── 3-2. System Metrics ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">3-2. 시스템 분석 지표</h3>
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="col-span-2">
                    <label className="block font-mono text-[12px] text-[#929292]">OS 버전</label>
                    <input type="text" value={data.systemMetrics.osVersion}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, osVersion: e.target.value } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">커널 버전</label>
                    <input type="text" value={data.systemMetrics.kernelVersion}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, kernelVersion: e.target.value } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">가동시간 (Uptime)</label>
                    <input type="text" value={data.systemMetrics.uptime}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, uptime: e.target.value } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">CPU 코어</label>
                    <input type="number" value={data.systemMetrics.cpuCores}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, cpuCores: Number(e.target.value) } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">CPU 부하</label>
                    <input type="text" value={data.systemMetrics.cpuLoad}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, cpuLoad: e.target.value } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">총 메모리</label>
                    <input type="text" value={data.systemMetrics.totalMemory}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, totalMemory: e.target.value } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">사용 메모리</label>
                    <input type="text" value={data.systemMetrics.usedMemory}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, usedMemory: e.target.value } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">사용률 (%)</label>
                    <input type="number" min={0} max={100} value={data.systemMetrics.memoryUsagePercent}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, memoryUsagePercent: Number(e.target.value) } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">전체 프로세스</label>
                    <input type="number" value={data.systemMetrics.totalProcesses}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, totalProcesses: Number(e.target.value) } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block font-mono text-[12px] text-[#929292]">실행 서비스</label>
                    <input type="number" value={data.systemMetrics.runningServices}
                      onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, runningServices: Number(e.target.value) } }))}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block font-mono text-[12px] text-[#929292]">서비스 포트 (열린 포트)</label>
                  <input type="number" value={data.systemMetrics.openServicePorts}
                    onChange={e => setData(p => ({ ...p, systemMetrics: { ...p.systemMetrics, openServicePorts: Number(e.target.value) } }))}
                    className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                </div>
              </div>
            </section>

            {/* ── 4. Target Servers ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">4. 점검 대상 서버</h3>
              {data.targets.map((t, i) => (
                <details key={t.name + i} className="mb-2 border border-[#e2e8f0]">
                  <summary className="flex cursor-pointer items-center justify-between px-3 py-1.5 text-[12px] text-[#666666] hover:text-[#10b981]">
                    <span>{t.name}</span>
                    <button onClick={(e) => { e.preventDefault(); removeTarget(i); }}
                      className="ml-2 p-0.5 text-[#dc2626]/70 hover:text-[#dc2626]" title="삭제">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </summary>
                  <div className="px-3 pb-2 space-y-1.5 text-xs">
                    <input type="text" value={t.hostname} onChange={e => updateTarget(i, 'hostname', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#4a4a4a] focus:border-[#10b981] focus:outline-none" placeholder="Hostname" />
                    <input type="text" value={t.ip} onChange={e => updateTarget(i, 'ip', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#4a4a4a] focus:border-[#10b981] focus:outline-none" placeholder="IP" />
                    <input type="text" value={t.os} onChange={e => updateTarget(i, 'os', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#4a4a4a] focus:border-[#10b981] focus:outline-none" placeholder="OS" />
                    <input type="text" value={t.note} onChange={e => updateTarget(i, 'note', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#4a4a4a] focus:border-[#10b981] focus:outline-none" placeholder="비고" />
                    <button onClick={() => saveTargetToServer(t)}
                      className="mt-1 w-full border border-[#d1d5db] py-1 font-mono text-[12px] uppercase tracking-[0.06em] text-[#666666] transition-colors hover:border-[#10b981] hover:text-[#10b981]">
                      서버 정보 저장
                    </button>
                  </div>
                </details>
              ))}
              {data.targets.length === 0 && (
                <p className="py-4 text-center font-mono text-[12px] text-[#929292]">등록된 점검 대상 서버가 없습니다.</p>
              )}
              <div className="flex gap-2 mt-2">
                <button onClick={addTarget}
                  className="flex flex-1 items-center justify-center gap-1 border border-dashed border-[#d9dde3] py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#7d7d7d] hover:border-[#10b981]/60 hover:text-[#10b981]">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  서버 추가
                </button>
                {data.targets.length > 0 && (
                  <button onClick={saveAllTargets}
                    className="flex flex-1 items-center justify-center gap-1 border border-[#d1d5db] py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#666666] transition-colors hover:border-[#10b981] hover:text-[#10b981]">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                    전체 저장
                  </button>
                )}
              </div>
            </section>

            {/* ── 5. Company Info ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">5. 회사 정보</h3>
              <div className="space-y-2.5">
                <div>
                  <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">회사명</label>
                  <input type="text" value={data.company}
                    onChange={e => updateData('company', e.target.value)}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                </div>
                <div>
                  <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">부서</label>
                  <input type="text" value={data.department}
                    onChange={e => updateData('department', e.target.value)}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">발행일자</label>
                    <input type="date" value={data.issueDate}
                      onChange={e => updateData('issueDate', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">분류</label>
                    <input type="text" value={data.classification}
                      onChange={e => updateData('classification', e.target.value)}
                      className="w-full border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  </div>
                </div>
              </div>
            </section>

            {/* ── 6. Opinion ── */}
            <section>
              <h3 className="mb-3 border-b border-[#e2e8f0] pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">6. 총평 및 권고사항</h3>
              <div className="space-y-2">
                <div>
                  <label className="block font-mono text-[12px] text-[#929292]">자동 요약</label>
                  <textarea value={data.opinionAutoSummary}
                    onChange={e => updateData('opinionAutoSummary', e.target.value)}
                    rows={2}
                    className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none resize-y" />
                </div>
                <div>
                  <label className="block font-mono text-[12px] text-[#929292]">우선 조치 사항</label>
                  <textarea value={data.opinionPriorityAction}
                    onChange={e => updateData('opinionPriorityAction', e.target.value)}
                    rows={2}
                    className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none resize-y" />
                </div>
                <div>
                  <label className="block font-mono text-[12px] text-[#929292]">상세 권고사항</label>
                  <textarea value={data.opinion}
                    onChange={e => updateData('opinion', e.target.value)}
                    rows={5}
                    className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none resize-y" />
                </div>
              </div>
            </section>

            {gapSummary !== null && gapSummary.total > 0 && (
              <section className="border border-[#e2e8f0] p-3">
                <h4 className="mb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">Gap 분석 현황 (자동 연동)</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-amber-600/80">{gapSummary.complianceRate}%</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">준수율</div>
                  </div>
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-[#4a4a4a]">{gapSummary.total}</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">전체 항목</div>
                  </div>
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-emerald-600/80">{gapSummary.compliant}</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">적합</div>
                  </div>
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-[#dc2626]">{gapSummary.nonCompliant}</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">부적합</div>
                  </div>
                </div>
              </section>
            )}

            <div className="border border-[#e2e8f0] p-4">
              <h4 className="mb-1 font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">인쇄 및 PDF 다운로드</h4>
              <p className="mb-3 text-[12px] leading-relaxed text-[#888888]">인쇄는 브라우저 인쇄 창을, PDF 다운로드는 A4 다중 페이지 PDF 파일을 생성합니다.</p>
              <button onClick={handlePrint}
                className="flex w-full items-center justify-center gap-2 border border-[#10b981] bg-[#10b981] px-4 py-2 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                결과 보고서 인쇄 / PDF 저장
              </button>
              <button onClick={handlePdfDownload} disabled={pdfExporting}
                className="mt-2 flex w-full items-center justify-center gap-2 border border-[#d1d5db] px-4 py-2 text-[12px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981] hover:text-[#10b981] disabled:opacity-40">
                {pdfExporting ? (
                  <><span className="w-3.5 h-3.5 border-2 border-[#b0b0b0] border-t-white rounded-full animate-spin inline-block" /> PDF 생성 중…</>
                ) : (
                  <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2M7 9l5-5 5 5" /></svg> PDF 파일 다운로드</>
                )}
              </button>
            </div>

            <p className="text-center font-mono text-[12px] uppercase tracking-[0.06em] text-[#9c9c9c]">CERT SecurityAI Lab • Server Auditing Tool</p>
          </div>
        </aside>

        {/* ── Main Content (A4 Preview) ── */}
        <div ref={printRef} className="reports-print-area flex flex-1 justify-center bg-[#f8fafc] p-4 md:p-8 lg:p-12 xl:p-16">
          <div className="print-page w-full max-w-4xl overflow-x-auto break-keep border border-[#e2e8f0] bg-white p-6 text-slate-900 md:p-12">
            {/* ══════ COVER PAGE ══════ */}
            <div className="min-h-[1000px] flex flex-col justify-between border-b border-slate-100 pb-16 print:border-none print:min-h-0 print:pb-0">
              {/* Signature Table */}
              <div className="flex justify-end mb-16">
                <table className="border-collapse border border-slate-300 text-xs w-64 text-center">
                  <tbody>
                    <tr className="bg-slate-50">
                      <td className="border border-slate-300 py-1 w-1/3 text-gray-800 font-medium">담당자</td>
                      <td className="border border-slate-300 py-1 w-1/3 text-gray-800 font-medium">관리자</td>
                      <td className="border border-slate-300 py-1 w-1/3 text-gray-800 font-medium">책임자</td>
                    </tr>
                    <tr className="h-16">
                      <td className="border border-slate-300 px-1 pt-12 relative align-bottom text-[12px] text-slate-400 font-semibold">{data.officer} (인)</td>
                      <td className="border border-slate-300 px-1 pt-12 relative align-bottom text-[12px] text-slate-400 font-semibold">{data.manager} (인)</td>
                      <td className="border border-slate-300 px-1 pt-12 relative align-bottom text-[12px] text-slate-400 font-semibold">{data.director} (인)</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Title */}
              <div className="my-auto text-center py-20">
                <div className="mb-4 inline-block bg-[#0A0A0B] px-4 py-1.5 font-mono text-[12px] uppercase tracking-[0.2em] text-[#ECECE8]">
                  TECHNICAL SECURITY AUDIT
                </div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-normal">
                  {data.title}
                </h1>
                <p className="text-slate-500 mt-4 text-base">
                  점검 기간: {formatDate(data.startDate)} ~ {formatDate(data.endDate)}
                </p>
              </div>

              {/* Footer Info */}
              <div className="border-t border-slate-200 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-slate-500">
                <div>
                  <p className="font-bold text-slate-700 text-sm">{data.company}</p>
                  <p className="mt-1">기준: 주요정보통신기반시설 취약점 분석·평가 기준</p>
                </div>
                <div className="mt-4 md:mt-0 text-right">
                  <p>발행일자: {data.issueDate}</p>
                  <p className="mt-1">분류: {data.classification}</p>
                </div>
              </div>
            </div>

            {/* ══════ TABLE OF CONTENTS ══════ */}
            <div className="print:break-before-page pt-12 min-h-[1000px]">
              <h2 className="text-xl font-bold text-slate-900 mb-8 pb-3 border-b-2 border-slate-800">목 차</h2>
              <div className="space-y-6 text-base max-w-xl mx-auto py-12">
                {[
                  { section: '1. 개요', subs: ['1.1 목적', '1.2 점검 대상', '1.3 점검 방법', '1.4 점검 항목'], page: '3' },
                  { section: '2. 보안 점검 수행내역', subs: ['2.1 보안점검 결과 요약', '2.2 시스템 분석 지표'], page: '5' },
                  { section: '3. 상세 보안 점검 결과', subs: ['3.1 위험도별 취약점 상세 결과', '3.2 서버별 조치 권고 가이드'], page: '7' },
                  { section: '4. 총평 및 권고사항', subs: [], page: '9' },
                ].map((item) => (
                  <div key={item.section}>
                    <div className="flex justify-between items-end">
                      <span className="font-semibold text-slate-800">{item.section}</span>
                      <span className="border-b border-dotted border-slate-400 flex-1 mx-4 h-1"></span>
                      <span className="text-slate-500">{item.page}</span>
                    </div>
                    {item.subs.map(sub => (
                      <div key={sub} className="pl-4 flex justify-between items-end text-sm text-slate-600 mt-2">
                        <span>{sub}</span>
                        <span className="border-b border-dotted border-slate-300 flex-1 mx-4 h-1"></span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* ══════ SECTION 1: 개요 ══════ */}
            <div className="print:break-before-page pt-12">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span className="bg-slate-900 text-white w-6 h-6  flex items-center justify-center text-sm">1</span>
                개 요
              </h2>

              <div className="space-y-6 pl-2">
                {/* 1.1 Purpose */}
                <div>
                  <h3 className="font-bold text-slate-800 text-base mb-2">1.1 목 적</h3>
                  <p className="text-slate-600 leading-relaxed text-justify text-sm">{data.purpose}</p>
                </div>

                {/* 1.2 Target Servers */}
                <div>
                  <h3 className="font-bold text-slate-800 text-base mb-2">1.2 점검 대상</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-slate-300 text-xs text-center">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-slate-700">
                          <th className="border border-slate-300 px-3 py-2">순번</th>
                          <th className="border border-slate-300 px-3 py-2">서버이름</th>
                          <th className="border border-slate-300 px-3 py-2">HostName</th>
                          <th className="border border-slate-300 px-3 py-2">IP Address</th>
                          <th className="border border-slate-300 px-3 py-2">OS/Version</th>
                          <th className="border border-slate-300 px-3 py-2">비고</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {data.targets.map((t, i) => (
                          <tr key={t.name}>
                            <td className="border border-slate-300 px-3 py-2">{i + 1}</td>
                            <td className="border border-slate-300 px-3 py-2 font-semibold">{t.name}</td>
                            <td className="border border-slate-300 px-3 py-2 text-slate-600">{t.hostname}</td>
                            <td className="border border-slate-300 px-3 py-2 font-mono text-xs">{t.ip}</td>
                            <td className="border border-slate-300 px-3 py-2 text-xs">{t.os}</td>
                            <td className="border border-slate-300 px-3 py-2 text-slate-500">{t.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 1.3 Check Methods */}
                <div>
                  <h3 className="font-bold text-slate-800 text-base mb-2">1.3 점검 방법</h3>
                  <p className="text-slate-600 mb-4 leading-relaxed text-sm">{data.methodDescription}</p>
                  <table className="w-full border-collapse border border-slate-300 text-xs text-center">
                    <thead className="bg-slate-50">
                      <tr className="font-bold">
                        <td className="border border-slate-300 py-1.5 w-1/4">구분</td>
                        <td className="border border-slate-300 py-1.5 w-1/2">점검 방법</td>
                        <td className="border border-slate-300 py-1.5 w-1/4">비고</td>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 py-2 font-semibold">체크리스트 기반</td>
                        <td className="border border-slate-300 py-2 text-left px-3">가이드라인 매칭식 수동 점검 및 계정 현황 검토</td>
                        <td className="border border-slate-300 py-2 text-slate-500">인터뷰 병행</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 py-2 font-semibold">스크립트 자동 진단</td>
                        <td className="border border-slate-300 py-2 text-left px-3">보안 진단 스크립트 실행을 통한 시스템 권한 및 취약 로깅 수집</td>
                        <td className="border border-slate-300 py-2 text-slate-500">Shell Script</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* ══════ SECTION 2: 보안 점검 수행내역 ══════ */}
            <div className="print:break-before-page pt-12">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span className="bg-slate-900 text-white w-6 h-6  flex items-center justify-center text-sm">2</span>
                보안 점검 수행내역
              </h2>

              <div className="space-y-8 pl-2">
                {/* 2.1 Summary */}
                <div>
                  <h3 className="font-bold text-slate-800 text-base mb-2">2.1 보안점검 결과 요약</h3>
                  <p className="text-slate-600 mb-4 leading-relaxed text-sm">
                    {data.summaryText}
                    {' '}전체 점검항목 {data.checkItems.length}개 항목 중 취약 <span className="font-bold text-red-600">{totalFailed}개</span>,
                    양호 <span className="font-bold text-green-600">{totalPass}개</span>로 나타났습니다.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {/* Stats Table */}
                    <div className="border border-slate-200  p-3">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 text-center">전체 진단 통계 (등급별)</h4>
                      <table className="w-full border-collapse border border-slate-300 text-xs text-center">
                        <thead className="bg-slate-50">
                          <tr className="font-semibold text-slate-700">
                            <th className="border border-slate-300 py-1">위험도</th>
                            <th className="border border-slate-300 py-1">항목 수</th>
                            <th className="border border-slate-300 py-1 text-green-600">양호</th>
                            <th className="border border-slate-300 py-1 text-red-600">취약</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.stats.map(s => (
                            <tr key={s.importance}>
                              <td className={`border border-slate-300 py-1 ${impStyle(s.importance)}`}>{s.importance}</td>
                              <td className="border border-slate-300 py-1">{s.total}</td>
                              <td className="border border-slate-300 py-1">{s.ok}</td>
                              <td className="border border-slate-300 py-1 text-red-600 font-bold">{s.nok}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Donut Chart */}
                    <div className="border border-slate-200  p-3 flex flex-col justify-between">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 text-center">위험 비율 분석</h4>
                      {data.checkItems.length > 0 ? (
                      <div className="flex items-center justify-around h-full">
                        <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 96 96">
                          <circle cx="48" cy="48" r="36" fill="transparent" stroke="#e2e8f0" strokeWidth="8" />
                          <circle cx="48" cy="48" r="36" fill="transparent" stroke="#10b981" strokeWidth="8"
                            strokeDasharray="226" strokeDashoffset={226 - (226 * passRate / 100)} />
                        </svg>
                        <div className="text-xs space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-3 h-3 bg-emerald-500 rounded-full inline-block"></span>
                            <span className="text-slate-600">양호율 ({passRate}%)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-3 h-3 bg-red-500 rounded-full inline-block"></span>
                            <span className="text-slate-600">취약율 ({100 - passRate}%)</span>
                          </div>
                        </div>
                      </div>
                      ) : (
                      <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                        진단 데이터가 없습니다. 먼저 진단을 실행해주세요.
                      </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2.2 System Metrics */}
                <div>
                  <h3 className="font-bold text-slate-800 text-base mb-2">2.2 시스템 분석 지표 데이터</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* System Metrics (OS/CPU/Memory/Services) */}
                    <div className="bg-slate-50  p-4 border border-slate-200">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">시스템 기본 정보</h4>
                      <table className="w-full border-collapse text-xs text-left">
                        <tbody className="divide-y divide-slate-200">
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium w-1/3">OS 버전</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.osVersion}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">커널 버전</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.kernelVersion}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">가동시간</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.uptime}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">CPU 코어</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.cpuCores} 코어</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">CPU 부하</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.cpuLoad}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">메모리</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.usedMemory} / {data.systemMetrics.totalMemory} ({data.systemMetrics.memoryUsagePercent}%)</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">전체 프로세스</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.totalProcesses}개</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">실행 서비스</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.runningServices}개</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 text-slate-500 font-medium">열린 포트</td>
                            <td className="py-1.5 font-semibold text-slate-800">{data.systemMetrics.openServicePorts}개</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Disk Usage */}
                    <div className="bg-slate-50  p-4 border border-slate-200">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">디스크 사용률 현황</h4>
                      <div className="space-y-3 text-xs">
                        {data.diskUsage.map(d => (
                          <div key={d.mount}>
                            <div className="flex justify-between mb-1">
                              <span className="font-semibold text-slate-700">{d.mount}</span>
                              <span className="text-slate-600 font-bold">{d.usage}%</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2">
                              <div className={`${diskColor(d.usage)} h-2 transition-all`} style={{ width: `${d.usage}%` }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Network Traffic */}
                    <div className="bg-slate-50  p-4 border border-slate-200 flex flex-col justify-between">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">네트워크 인터페이스별 트래픽</h4>
                      <table className="w-full border-collapse text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-300 text-slate-500 font-semibold">
                            <th className="py-1">인터페이스</th>
                            <th className="py-1">수신(RX)</th>
                            <th className="py-1">송신(TX)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {data.netInterfaces.map(net => (
                            <tr key={net.name}>
                              <td className="py-2 font-mono font-bold text-slate-800">{net.name}</td>
                              <td className="py-2">{net.rx}</td>
                              <td className="py-2">{net.tx}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ══════ SECTION 3: 상세 보안 점검 결과 ══════ */}
            <div className="print:break-before-page pt-12">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span className="bg-slate-900 text-white w-6 h-6  flex items-center justify-center text-sm">3</span>
                상세 보안 점검 결과
              </h2>

              {/* Filter Toolbar */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-slate-300 p-3 no-print">
                <span className="text-xs font-bold text-slate-600">목록 필터:</span>
                <div className="flex gap-1">
                  {['all', '상', '중', '하'].map(imp => (
                    <button key={imp}
                      onClick={() => setFilterImportance(imp)}
                      className={`px-2.5 py-1 text-xs  font-medium transition ${filterImportance === imp ? 'bg-slate-900 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                      {imp === 'all' ? '전체' : imp}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {[{ v: 'all', l: '모든 결과' }, { v: '취약', l: '취약' }, { v: '양호', l: '양호' }].map(s => (
                    <button key={s.v}
                      onClick={() => setFilterStatus(s.v)}
                      className={`px-2.5 py-1 text-xs  font-medium transition ${filterStatus === s.v ? (s.v === '취약' ? 'bg-red-700 text-white' : 'bg-slate-800 text-white') : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                      {s.l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Checklist Table */}
              <div className="overflow-x-auto mb-8">
                <table className="w-full border-collapse border border-slate-300 text-xs" id="checklist-table">
                  <thead>
                    <tr className="bg-slate-100 font-bold text-slate-700 text-center">
                      <th className="border border-slate-300 px-2 py-2 w-[8%]">순번</th>
                      <th className="border border-slate-300 px-2 py-2 w-[15%]">카테고리</th>
                      <th className="border border-slate-300 px-3 py-2 text-left w-[40%]">점검 항목</th>
                      <th className="border border-slate-300 px-2 py-2 w-[10%]">중요도</th>
                      <th className="border border-slate-300 px-2 py-2 w-[10%]">점수</th>
                      <th className="border border-slate-300 px-2 py-2 w-[15%]">결과</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allFiltered.map((item) => (
                      <tr key={item.id} className="checklist-row text-center">
                        <td className="border border-slate-300 py-1.5 font-semibold">{item.id}</td>
                        <td className="border border-slate-300 py-1.5 text-slate-600">{item.category}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-left font-medium">{item.title}</td>
                        <td className={`border border-slate-300 py-1.5 ${impStyle(item.importance)}`}>{item.importance}</td>
                        <td className="border border-slate-300 py-1.5">{item.score}점</td>
                        <td className="border border-slate-300 py-1.5">
                          <span className={`px-1.5 py-0.5  text-[12px] font-bold border ${statusBadge(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Remediation Detail Cards */}
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 text-base mb-2">3.2 주요 취약점 조치 권고 가이드</h3>
                {data.remediations.filter(r => {
                  if (filterImportance !== 'all' && r.importance !== filterImportance) return false;
                  return true;
                }).map((rem) => (
                  <details key={rem.id} className="border border-slate-200  overflow-hidden bg-white ">
                    <summary className="p-3 md:p-4 flex items-center justify-between cursor-pointer bg-slate-50 hover:bg-slate-100 border-b border-slate-200">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 text-[12px] font-bold  border ${impStyle(rem.importance).replace('font-bold', '')} ${
                          rem.importance === '상' ? 'bg-red-50 text-red-700 border-red-200' :
                          rem.importance === '중' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          'bg-yellow-50 text-yellow-700 border-yellow-200'
                        }`}>
                          {rem.importance}
                        </span>
                        <div>
                          <span className="text-[12px] text-slate-400 block">{rem.category}</span>
                          <span className="text-sm font-bold text-slate-800">{rem.title}</span>
                        </div>
                      </div>
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </summary>
                    <div className="p-4 space-y-3 text-xs">
                      <p className="text-slate-600 leading-relaxed">{rem.desc}</p>
                      {rem.impact && (
                        <div className="bg-red-50 border border-red-200  p-3">
                          <span className="text-[12px] font-bold text-red-600 block mb-0.5">영향도</span>
                          <p className="text-xs text-red-800">{rem.impact}</p>
                        </div>
                      )}
                      {rem.evidenceLog && (
                        <div className="bg-slate-50 border border-slate-200  p-3">
                          <span className="text-[12px] font-bold text-slate-500 block mb-0.5">근거 자료</span>
                          <pre className="text-xs text-slate-600 whitespace-pre-wrap font-mono">{rem.evidenceLog}</pre>
                        </div>
                      )}
                      <div className="border border-gray-300 bg-gray-50  p-3">
                        <span className="text-[12px] font-bold text-gray-600 block mb-1">[조치 가이드]</span>
                        <pre className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap font-sans">{rem.recommendation}</pre>
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            </div>

            {/* ══════ SECTION 4: 총평 및 권고사항 ══════ */}
            <div className="print:break-before-page pt-12">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span className="bg-slate-900 text-white w-6 h-6  flex items-center justify-center text-sm">4</span>
                총평 및 권고사항
              </h2>

              {/* 자동 생성 요약 템플릿 */}
              {data.opinionAutoSummary && (
                <div className="bg-emerald-50 border border-emerald-200  p-5 md:p-6 mb-4">
                  <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    진단 결과 요약
                  </h4>
                  <p className="text-sm text-emerald-900 leading-relaxed whitespace-pre-wrap">{data.opinionAutoSummary}</p>
                </div>
              )}

              {/* 상세 총평 */}
              <div className="bg-slate-50 border border-slate-200  p-5 md:p-6">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">상세 진단 의견</h4>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{data.opinion}</p>
              </div>

              {/* 우선 조치 사항 */}
              {data.opinionPriorityAction && (
                <div className="mt-4 bg-amber-50 border border-amber-200  p-5 md:p-6">
                  <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    우선 조치 사항
                  </h4>
                  <p className="text-sm text-amber-900 leading-relaxed whitespace-pre-wrap">{data.opinionPriorityAction}</p>
                </div>
              )}

              {/* 종합 진단 결과 / 우선 조치 권고 */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200  p-4 ">
                  <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    종합 진단 결과
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    전체 점검 항목 <strong className="text-slate-800">{data.checkItems.length}개</strong> 중
                    <strong className="text-green-600"> {totalPass}개 양호</strong>,
                    <strong className="text-red-600"> {totalFailed}개 취약</strong>으로
                    종합 준수율 <strong className={passRate >= 80 ? 'text-green-600' : passRate >= 60 ? 'text-amber-600' : 'text-red-600'}>{passRate}%</strong>입니다.
                    {passRate >= 80 ? ' 시스템이 비교적 안정적인 상태입니다.' : ' 체계적인 보안 개선이 필요합니다.'}
                  </p>
                </div>
                <div className="bg-white border border-slate-200  p-4 ">
                  <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    우선 조치 권고 사항
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    상위 위험도({data.stats.find(s => s.importance === '상')?.nok || 0}건) 항목에 대해
                    1차적인 긴급 조치를 진행하고, 중위험 항목은 단계별 개선 계획을 수립하여 이행하시기 바랍니다.
                    조치 완료 후 재진단을 통해 개선 여부를 확인해야 합니다.
                  </p>
                </div>
              </div>
            </div>

            {/* ══════ FOOTER ══════ */}
            <div className="mt-12 border-t border-slate-200 pt-5 text-center text-[12px] text-slate-400">
              <p>© {data.company || COMPANY_FALLBACK}. All Rights Reserved.</p>
              <p className="mt-1 font-mono">Generated by CERT SecurityAI Lab</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';
import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';

interface VulnFinding {
  id: string;
  title: string;
  description: string;
  severity: string;
  recommendation: string;
}

interface DiagnosticData {
  id: string;
  ipAddress: string;
  hostname: string | null;
  osInfo: string | null;
  status: string;
  vulnerabilities: VulnFinding[];
  openPorts: string[] | null;
  services: string[] | null;
  createdAt: string;
}

interface EvalData {
  id: string;
  diagnosticId: string;
  checkId: string;
  originalSeverity: string;
  adjustedSeverity: string | null;
  confidentiality: string | null;
  integrity: string | null;
  availability: string | null;
  situationDesc: string | null;
  complianceStatus: string | null;
  ismsControls: string | null;
  remediationPlan: string | null;
  ownerName: string | null;
  remediationMethod: string | null;
  dueDate: string | null;
  verificationMethod: string | null;
  isCompleted: boolean;
  completionDate: string | null;
  isVerified: boolean;
  evidenceConfirmed: boolean;
}

const SEVERITY_OPTIONS = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const CIA_OPTIONS = ['HIGH', 'MEDIUM', 'LOW'];
const COMPLIANCE_OPTIONS = [
  { value: 'compliant', label: '적합' },
  { value: 'partial', label: '부분적합' },
  { value: 'non_compliant', label: '부적합' },
];

const ISMS_DOMAINS: Record<string, { code: string; title: string }[]> = {
  '관리체계 수립': [
    { code: 'ISMS-P-001', title: '정보보호 방침 수립 및 시행' },
    { code: 'ISMS-P-002', title: '정보보호 전담조직 구성' },
    { code: 'ISMS-P-003', title: '정보보호 책임자 지정' },
    { code: 'ISMS-P-046', title: '정보보호 문서 관리' },
    { code: 'ISMS-P-047', title: '기록 관리' },
    { code: 'ISMS-P-048', title: '정보보호 내부심사' },
    { code: 'ISMS-P-049', title: '정보보호 경영검토' },
    { code: 'ISMS-P-069', title: '관련 법규 준수' },
    { code: 'ISMS-P-084', title: '정보보호 KPI 관리' },
    { code: 'ISMS-P-096', title: 'ISMS-P 인증 유지관리' },
    { code: 'ISMS-P-101', title: '지속적 개선 활동' },
  ],
  '보안운영 관리': [
    { code: 'ISMS-P-004', title: '정보자산 목록 관리' },
    { code: 'ISMS-P-005', title: '정보자산 분류 및 평가' },
    { code: 'ISMS-P-006', title: '정보보호 위험분석' },
    { code: 'ISMS-P-007', title: '정보보호 위험처리' },
    { code: 'ISMS-P-050', title: '시스템 변경 관리' },
    { code: 'ISMS-P-051', title: '보안패치 관리' },
    { code: 'ISMS-P-052', title: '저장매체 보안 관리' },
    { code: 'ISMS-P-070', title: '시스템 구성 관리' },
    { code: 'ISMS-P-071', title: '시스템 용량 관리' },
    { code: 'ISMS-P-085', title: '모바일 기기 보안관리' },
    { code: 'ISMS-P-086', title: 'BYOD 보안정책' },
    { code: 'ISMS-P-097', title: '위협인텔리전스 활용' },
  ],
  '접근통제 관리': [
    { code: 'ISMS-P-008', title: '사용자 등록 및 해지' },
    { code: 'ISMS-P-009', title: '접근권한 정기 검토' },
    { code: 'ISMS-P-010', title: '시스템 접근 제한' },
    { code: 'ISMS-P-011', title: '고유식별정보 접근통제' },
    { code: 'ISMS-P-053', title: '원격접속 보안' },
    { code: 'ISMS-P-054', title: '재택근무 보안' },
    { code: 'ISMS-P-072', title: '관리자 계정 관리' },
    { code: 'ISMS-P-073', title: '특권접근 세션 관리' },
    { code: 'ISMS-P-087', title: 'Zero Trust 아키텍처' },
  ],
  '기술적 보안': [
    { code: 'ISMS-P-021', title: '악성코드 방지 조치' },
    { code: 'ISMS-P-022', title: '정보시스템 백업' },
    { code: 'ISMS-P-023', title: '백업 복구 테스트' },
    { code: 'ISMS-P-024', title: '접속로그 기록 및 관리' },
    { code: 'ISMS-P-025', title: '접속로그 분석 및 점검' },
    { code: 'ISMS-P-026', title: '중요정보 암호화 저장' },
    { code: 'ISMS-P-027', title: '중요정보 암호화 전송' },
    { code: 'ISMS-P-028', title: '방화벽 설치·운영' },
    { code: 'ISMS-P-029', title: '침입탐지/방지 시스템' },
    { code: 'ISMS-P-030', title: 'DDoS 방어 조치' },
    { code: 'ISMS-P-055', title: '웹 애플리케이션 보안' },
    { code: 'ISMS-P-056', title: '웹 취약점 점검' },
    { code: 'ISMS-P-057', title: '이메일 보안 조치' },
    { code: 'ISMS-P-058', title: 'endpoint 보안 관리' },
    { code: 'ISMS-P-059', title: 'USB 저장매체 통제' },
    { code: 'ISMS-P-074', title: '다중인증(MFA) 적용' },
    { code: 'ISMS-P-075', title: '패스워드 정책 관리' },
    { code: 'ISMS-P-076', title: 'DLP 시스템 운영' },
    { code: 'ISMS-P-077', title: '중요정보 반출 통제' },
    { code: 'ISMS-P-088', title: '보안관제센터(SOC) 운영' },
    { code: 'ISMS-P-089', title: '보안이벤트 상관분석' },
    { code: 'ISMS-P-098', title: 'EDR/XDR 솔루션 운영' },
  ],
  '정보보호 교육': [
    { code: 'ISMS-P-012', title: '임직원 정보보호 교육' },
    { code: 'ISMS-P-013', title: '정보보호 전문가 양성' },
  ],
  '보안점검 관리': [
    { code: 'ISMS-P-014', title: '정보보호 자체점검' },
    { code: 'ISMS-P-015', title: '모의해킹 실시' },
    { code: 'ISMS-P-016', title: '보안취약점 분석·평가' },
  ],
  '물리적 보안': [
    { code: 'ISMS-P-017', title: '보안구역 설정 및 관리' },
    { code: 'ISMS-P-018', title: '출입통제 시스템 운영' },
    { code: 'ISMS-P-019', title: '전기·냉방 시설 관리' },
    { code: 'ISMS-P-020', title: '소방 시설 관리' },
  ],
  '개인정보 보호': [
    { code: 'ISMS-P-031', title: '개인정보 처리방침 공개' },
    { code: 'ISMS-P-032', title: '개인정보 수집·이용 동의' },
    { code: 'ISMS-P-033', title: '개인정보 파기 절차' },
    { code: 'ISMS-P-034', title: '개인정보 파기 방법' },
    { code: 'ISMS-P-060', title: '개인정보 안전성 확보' },
    { code: 'ISMS-P-061', title: '개인정보 접근기록 관리' },
    { code: 'ISMS-P-062', title: '개인정보 처리 위탁 관리' },
    { code: 'ISMS-P-063', title: '개인정보 영향평가' },
    { code: 'ISMS-P-078', title: '개인정보主体 권리 보장' },
    { code: 'ISMS-P-079', title: '개인정보 열람·정정·삭제' },
    { code: 'ISMS-P-090', title: '가명정보 처리 관리' },
    { code: 'ISMS-P-091', title: '개인정보 국외이전 관리' },
    { code: 'ISMS-P-099', title: 'Privacy by Design 적용' },
  ],
  '업무연속성 관리': [
    { code: 'ISMS-P-035', title: '보안사고 대응 절차' },
    { code: 'ISMS-P-036', title: '보안사고 보고 체계' },
    { code: 'ISMS-P-037', title: '재해복구 계획 수립' },
    { code: 'ISMS-P-038', title: '재해복구 훈련 실시' },
    { code: 'ISMS-P-064', title: '백업센터 운영' },
    { code: 'ISMS-P-080', title: '업무연속성계획 수립' },
    { code: 'ISMS-P-092', title: '복구목표설정 및 관리' },
    { code: 'ISMS-P-100', title: '사이버보험 가입 관리' },
  ],
  '공급망 보안': [
    { code: 'ISMS-P-039', title: '보안업무 외부위탁 관리' },
    { code: 'ISMS-P-040', title: '위탁업체 보안점검' },
    { code: 'ISMS-P-065', title: '공급망 보안위험 관리' },
    { code: 'ISMS-P-081', title: '보안계약서 관리' },
    { code: 'ISMS-P-093', title: '제3자 보안평가' },
  ],
  '클라우드 보안': [
    { code: 'ISMS-P-041', title: '클라우드 서비스 보안기준' },
    { code: 'ISMS-P-042', title: '클라우드 데이터 보호' },
    { code: 'ISMS-P-066', title: '클라우드 보안 모니터링' },
    { code: 'ISMS-P-082', title: '클라우드 보안 거버넌스' },
    { code: 'ISMS-P-094', title: '클라우드 서비스 공급자 평가' },
  ],
  '개발보안': [
    { code: 'ISMS-P-043', title: '보안개발절차 수립' },
    { code: 'ISMS-P-044', title: '소스코드 보안검토' },
    { code: 'ISMS-P-045', title: '보안테스트 실시' },
    { code: 'ISMS-P-067', title: '오픈소스 보안 관리' },
    { code: 'ISMS-P-068', title: 'API 보안 관리' },
    { code: 'ISMS-P-083', title: 'CI/CD 파이프라인 보안' },
    { code: 'ISMS-P-095', title: '정적/동적 보안테스트' },
  ],
};

const getSeverityColor = (s: string) => {
  const sev = s.toLowerCase();
  if (sev === 'critical') return 'text-red-400 bg-red-900/20 border-red-800/30';
  if (sev === 'high') return 'text-orange-400 bg-orange-900/20 border-orange-800/30';
  if (sev === 'medium') return 'text-yellow-400 bg-yellow-900/20 border-yellow-800/30';
  return 'text-green-400 bg-green-900/20 border-green-800/30';
};

export default function EvaluationForm() {
  const params = useParams<{ diagnosticId: string }>();
  const diagnosticId = params?.diagnosticId || '';
  const router = useRouter();
  const [diagnostic, setDiagnostic] = useState<DiagnosticData | null>(null);
  const [evaluations, setEvaluations] = useState<Record<string, EvalData>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [activeVuln, setActiveVuln] = useState<number>(0);
  const [showISMSSelector, setShowISMSSelector] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const diagRes = await fetch(`/api/diagnostics?id=${diagnosticId}`);
      const evalRes = await fetch(`/api/evaluations?diagnosticId=${diagnosticId}`);

      if (diagRes.ok) {
        const data = await diagRes.json();
        setDiagnostic(data.diagnostic);
      }
      if (evalRes.ok) {
        const data = await evalRes.json();
        const evalMap: Record<string, EvalData> = {};
        data.evaluations.forEach((ev: EvalData) => {
          evalMap[ev.checkId] = ev;
        });
        setEvaluations(evalMap);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [diagnosticId]);

  const vulns = diagnostic?.vulnerabilities || [];
  const currentVuln = vulns[activeVuln];
  const currentEval = currentVuln ? evaluations[currentVuln.id] : null;

  const [form, setForm] = useState({
    adjustedSeverity: '',
    confidentiality: '',
    integrity: '',
    availability: '',
    complianceStatus: '',
    ismsControls: [] as string[],
    remediationPlan: '',
    ownerName: '',
    remediationMethod: '',
    dueDate: '',
    verificationMethod: '',
    isCompleted: false,
    isVerified: false,
    evidenceConfirmed: false,
  });

  useEffect(() => {
    if (currentEval) {
      setForm({
        adjustedSeverity: currentEval.adjustedSeverity || '',
        confidentiality: currentEval.confidentiality || '',
        integrity: currentEval.integrity || '',
        availability: currentEval.availability || '',
        complianceStatus: currentEval.complianceStatus || '',
        ismsControls: currentEval.ismsControls ? JSON.parse(currentEval.ismsControls) : [],
        remediationPlan: currentEval.remediationPlan || '',
        ownerName: currentEval.ownerName || '',
        remediationMethod: currentEval.remediationMethod || '',
        dueDate: currentEval.dueDate ? currentEval.dueDate.split('T')[0] : '',
        verificationMethod: currentEval.verificationMethod || '',
        isCompleted: currentEval.isCompleted || false,
        isVerified: currentEval.isVerified || false,
        evidenceConfirmed: currentEval.evidenceConfirmed || false,
      });
    } else if (currentVuln) {
      setForm({
        adjustedSeverity: currentVuln.severity.toUpperCase(),
        confidentiality: '',
        integrity: '',
        availability: '',
        complianceStatus: '',
        ismsControls: [],
        remediationPlan: currentVuln.recommendation || '',
        ownerName: '',
        remediationMethod: '',
        dueDate: '',
        verificationMethod: '',
        isCompleted: false,
        isVerified: false,
        evidenceConfirmed: false,
      });
    }
  }, [currentVuln, currentEval]);

  const handleSave = async () => {
    if (!diagnostic || !currentVuln) return;
    setSaving(true);
    setSavingId(currentVuln.id);
    setSaveMessage('');

    try {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagnosticId: diagnostic.id,
          checkId: currentVuln.id,
          originalSeverity: currentVuln.severity.toUpperCase(),
          adjustedSeverity: form.adjustedSeverity || undefined,
          confidentiality: form.confidentiality || undefined,
          integrity: form.integrity || undefined,
          availability: form.availability || undefined,
          complianceStatus: form.complianceStatus || undefined,
          ismsControls: form.ismsControls.length > 0 ? form.ismsControls : undefined,
          remediationPlan: form.remediationPlan || undefined,
          ownerName: form.ownerName || undefined,
          remediationMethod: form.remediationMethod || undefined,
          dueDate: form.dueDate || undefined,
          verificationMethod: form.verificationMethod || undefined,
          isCompleted: form.isCompleted,
          isVerified: form.isVerified,
          evidenceConfirmed: form.evidenceConfirmed,
        }),
      });

      if (res.ok) {
        setSaveMessage('저장 완료');
        await fetchData();
      } else {
        setSaveMessage('저장 실패');
      }
    } catch {
      setSaveMessage('오류 발생');
    }
    setSaving(false);
    setSavingId(null);
  };

  const toggleISMSControl = (code: string) => {
    setForm(prev => ({
      ...prev,
      ismsControls: prev.ismsControls.includes(code)
        ? prev.ismsControls.filter(c => c !== code)
        : [...prev.ismsControls, code],
    }));
  };

  const allControls = useMemo(() => Object.values(ISMS_DOMAINS).flat(), []);

  const ismsCount = (domain: string) => {
    const domainCodes = ISMS_DOMAINS[domain]?.map(c => c.code) || [];
    return form.ismsControls.filter(c => domainCodes.includes(c)).length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-text-secondary">로딩 중...</p>
      </div>
    );
  }

  if (!diagnostic) {
    return (
      <div className="text-center py-12">
        <p className="text-text-secondary">진단 정보를 불러올 수 없습니다.</p>
        <Button variant="primary" className="mt-4" onClick={() => router.push('/dashboard/diagnostics')}>목록으로</Button>
      </div>
    );
  }

  const severityCounts = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    vulns.forEach(v => {
      const s = v.severity.toLowerCase();
      if (s === 'critical') counts.critical++;
      else if (s === 'high') counts.high++;
      else if (s === 'medium') counts.medium++;
      else counts.low++;
    });
    return counts;
  }, [vulns]);

  const evalCounts = useMemo(() => {
    let completed = 0;
    let verified = 0;
    vulns.forEach(v => {
      const ev = evaluations[v.id];
      if (ev?.isCompleted) completed++;
      if (ev?.isVerified) verified++;
    });
    return { total: vulns.length, completed, verified, pending: vulns.length - completed };
  }, [vulns, evaluations]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[--text-primary]">취약점 평가</h1>
          <p className="text-sm text-[--text-secondary] mt-1">
            {diagnostic.hostname || diagnostic.ipAddress}
            {diagnostic.osInfo && ` · ${diagnostic.osInfo}`}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push('/dashboard/evaluations')}>목록</Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center p-3">
          <p className="text-xs text-text-secondary mb-1">전체 취약점</p>
          <p className="text-2xl font-bold text-brand-primary">{vulns.length}</p>
        </Card>
        <Card className="text-center p-3">
          <p className="text-xs text-text-secondary mb-1">평가 완료</p>
          <p className="text-2xl font-bold text-[--accent-green]">{evalCounts.completed}</p>
        </Card>
        <Card className="text-center p-3">
          <p className="text-xs text-text-secondary mb-1">미평가</p>
          <p className="text-2xl font-bold text-[--accent-red]">{evalCounts.pending}</p>
        </Card>
        <Card className="text-center p-3">
          <p className="text-xs text-text-secondary mb-1">확인 완료</p>
          <p className="text-2xl font-bold text-brand-accent">{evalCounts.verified}</p>
        </Card>
      </div>

      {/* Severity breakdown */}
      <div className="flex gap-2 flex-wrap">
        <Badge level="critical">치명 {severityCounts.critical}</Badge>
        <Badge level="high">높음 {severityCounts.high}</Badge>
        <Badge level="medium">보통 {severityCounts.medium}</Badge>
        <Badge level="low">낮음 {severityCounts.low}</Badge>
        <span className="text-xs text-text-secondary ml-2">
          {evalCounts.completed}/{evalCounts.total} 평가완료
        </span>
      </div>

      {/* Side-by-side layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vulnerability List */}
        <div className="lg:col-span-1 space-y-2">
          <h3 className="text-sm font-bold text-text-primary mb-2">취약점 목록</h3>
          {vulns.map((v, idx) => {
            const ev = evaluations[v.id];
            const isActive = idx === activeVuln;
            return (
              <button
                key={v.id}
                onClick={() => setActiveVuln(idx)}
                className={`w-full text-left p-3 rounded-lg border text-xs transition ${
                  isActive
                    ? 'bg-brand-accent/10 border-brand-accent/40 text-text-primary'
                    : 'bg-[--bg-surface] border-[--border-default] text-text-secondary hover:border-brand-accent/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold truncate">{v.title.substring(0, 40)}</span>
                  <span className={`shrink-0 ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold border ${getSeverityColor(v.severity)}`}>
                    {v.severity.toUpperCase().substring(0, 3)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {ev?.isVerified && <span className="text-[10px] text-green-400">✓확인</span>}
                  {ev?.isCompleted && !ev?.isVerified && <span className="text-[10px] text-yellow-400">✓평가</span>}
                  {!ev?.isCompleted && <span className="text-[10px] text-gray-500">-</span>}
                  <span className="text-[10px] text-text-secondary truncate">{v.id.substring(0, 8)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Evaluation Form */}
        <div className="lg:col-span-2 space-y-4">
          {currentVuln ? (
            <>
              {/* Current Vulnerability Info */}
              <Card>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">{currentVuln.title}</h3>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-bold border ${getSeverityColor(currentVuln.severity)}`}>
                      {currentVuln.severity.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-xs text-text-secondary">{currentVuln.id}</span>
                </div>
                <p className="text-sm text-text-secondary mb-3">{currentVuln.description}</p>
                <div className="p-3 bg-[--bg-elevated] border border-[--border-default] rounded-lg">
                  <span className="text-[10px] font-bold text-text-secondary">권장 조치</span>
                  <p className="text-sm text-text-primary mt-1">{currentVuln.recommendation}</p>
                </div>
              </Card>

              {/* Evaluation Form */}
              <Card>
                <h3 className="font-bold text-text-primary mb-4">CIA 평가</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(['confidentiality', 'integrity', 'availability'] as const).map(field => (
                    <div key={field}>
                      <label className="block text-xs font-bold text-text-secondary mb-1.5">
                        {field === 'confidentiality' ? '기밀성' : field === 'integrity' ? '무결성' : '가용성'}
                      </label>
                      <select
                        value={form[field]}
                        onChange={e => setForm(prev => ({ ...prev, [field]: e.target.value }))}
                        className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                      >
                        <option value="">선택안함</option>
                        {CIA_OPTIONS.map(o => (
                          <option key={o} value={o}>{o === 'HIGH' ? '상' : o === 'MEDIUM' ? '중' : '하'}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <h3 className="font-bold text-text-primary mb-4">심각도 및 준수 평가</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-text-secondary mb-1.5">조정 심각도</label>
                    <select
                      value={form.adjustedSeverity}
                      onChange={e => setForm(prev => ({ ...prev, adjustedSeverity: e.target.value }))}
                      className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                    >
                      <option value="">원본 유지</option>
                      {SEVERITY_OPTIONS.map(o => (
                        <option key={o} value={o}>{o === 'CRITICAL' ? '치명' : o === 'HIGH' ? '높음' : o === 'MEDIUM' ? '보통' : '낮음'}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-text-secondary mb-1.5">준수 상태</label>
                    <select
                      value={form.complianceStatus}
                      onChange={e => setForm(prev => ({ ...prev, complianceStatus: e.target.value }))}
                      className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                    >
                      <option value="">선택안함</option>
                      {COMPLIANCE_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>

              {/* ISMS Controls */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-text-primary">ISMS-P 연동 통제항목</h3>
                  <Button variant="outline" className="text-xs" onClick={() => setShowISMSSelector(!showISMSSelector)}>
                    {form.ismsControls.length > 0 ? `${form.ismsControls.length}개 선택됨` : '통제항목 선택'}
                  </Button>
                </div>
                {form.ismsControls.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {form.ismsControls.map(code => {
                      const ctrl = allControls.find(c => c.code === code);
                      return (
                        <span key={code} className="px-2 py-0.5 bg-brand-accent/10 border border-brand-accent/30 rounded text-[10px] text-brand-accent">
                          {code} {ctrl ? `- ${ctrl.title.substring(0, 15)}` : ''}
                          <button className="ml-1 text-red-400" onClick={() => toggleISMSControl(code)}>×</button>
                        </span>
                      );
                    })}
                  </div>
                )}
                {showISMSSelector && (
                  <div className="p-3 bg-[--bg-elevated] border border-[--border-default] rounded-lg max-h-64 overflow-y-auto">
                    <div className="flex gap-1 flex-wrap mb-2">
                      {Object.keys(ISMS_DOMAINS).map(domain => (
                        <button
                          key={domain}
                          onClick={() => setSelectedDomain(selectedDomain === domain ? '' : domain)}
                          className={`px-2 py-0.5 rounded text-[10px] border transition ${
                            selectedDomain === domain
                              ? 'bg-brand-accent/20 border-brand-accent/50 text-brand-accent'
                              : 'border-[--border-default] text-text-secondary hover:border-brand-accent/30'
                          }`}
                        >
                          {domain} ({ismsCount(domain)})
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1">
                      {(selectedDomain ? ISMS_DOMAINS[selectedDomain] || [] : allControls).map(ctrl => (
                        <label key={ctrl.code} className="flex items-center gap-2 cursor-pointer text-xs text-text-secondary hover:text-text-primary">
                          <input
                            type="checkbox"
                            checked={form.ismsControls.includes(ctrl.code)}
                            onChange={() => toggleISMSControl(ctrl.code)}
                            className="rounded border-[--border-default]"
                          />
                          <span className="font-mono text-[10px] text-text-secondary">{ctrl.code}</span>
                          {ctrl.title}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              {/* Remediation */}
              <Card>
                <h3 className="font-bold text-text-primary mb-4">조치 계획</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-text-secondary mb-1.5">조치 방안</label>
                    <textarea
                      value={form.remediationPlan}
                      onChange={e => setForm(prev => ({ ...prev, remediationPlan: e.target.value }))}
                      rows={3}
                      className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-text-secondary mb-1.5">담당자</label>
                      <input
                        value={form.ownerName}
                        onChange={e => setForm(prev => ({ ...prev, ownerName: e.target.value }))}
                        className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-text-secondary mb-1.5">조치 방법</label>
                      <input
                        value={form.remediationMethod}
                        onChange={e => setForm(prev => ({ ...prev, remediationMethod: e.target.value }))}
                        className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-text-secondary mb-1.5">완료 예정일</label>
                      <input
                        type="date"
                        value={form.dueDate}
                        onChange={e => setForm(prev => ({ ...prev, dueDate: e.target.value }))}
                        className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-text-secondary mb-1.5">확인 방법</label>
                      <input
                        value={form.verificationMethod}
                        onChange={e => setForm(prev => ({ ...prev, verificationMethod: e.target.value }))}
                        className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isCompleted}
                        onChange={e => setForm(prev => ({ ...prev, isCompleted: e.target.checked }))}
                        className="rounded border-[--border-default]"
                      />
                      조치 완료
                    </label>
                    <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isVerified}
                        onChange={e => setForm(prev => ({ ...prev, isVerified: e.target.checked }))}
                        className="rounded border-[--border-default]"
                      />
                      확인 완료
                    </label>
                    <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.evidenceConfirmed}
                        onChange={e => setForm(prev => ({ ...prev, evidenceConfirmed: e.target.checked }))}
                        className="rounded border-[--border-default]"
                      />
                      증적 확인
                    </label>
                  </div>
                </div>
              </Card>

              {/* Save Button */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button variant="primary" onClick={handleSave} disabled={saving}>
                    {saving ? '저장 중...' : '평가 저장'}
                  </Button>
                  {saveMessage && (
                    <span className={`text-xs ${saveMessage === '저장 완료' ? 'text-green-400' : 'text-red-400'}`}>
                      {saveMessage}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    className="text-xs"
                    disabled={activeVuln <= 0}
                    onClick={() => { setActiveVuln(prev => Math.max(0, prev - 1)); setSaveMessage(''); }}
                  >
                    ← 이전
                  </Button>
                  <span className="text-xs text-text-secondary">{activeVuln + 1} / {vulns.length}</span>
                  <Button
                    variant="outline"
                    className="text-xs"
                    disabled={activeVuln >= vulns.length - 1}
                    onClick={() => { setActiveVuln(prev => Math.min(vulns.length - 1, prev + 1)); setSaveMessage(''); }}
                  >
                    다음 →
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <Card className="text-center py-12">
              <p className="text-text-secondary">취약점 항목이 없습니다.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

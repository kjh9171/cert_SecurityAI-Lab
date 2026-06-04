'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { ProgressBar } from '@/app/(app)/ui/ProgressBar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';

// ============================================================
// 타입 정의
// ============================================================
interface GapData {
  id: string;
  status: string;
  operationStatus: string | null;
  certType: string | null;
  operationDetail: string | null;
  relatedDocs: string | null;
  evidenceRecords: string | null;
  evidence: string | null;
  assessment: string | null;
  remediation: string | null;
  relatedEvidence: string | null;
  interviewee: string | null;
  score: number;
  managerName: string | null;
  reviewDate: string | null;
}

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  description: string | null;
  requirement: string | null;
  objective: string | null;
  keyChecks: string | null;
  order: number;
  gap: GapData | null;
}

interface DomainStat {
  domain: string;
  total: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  score: number;
}

interface GapSummary {
  year: number;
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  complianceRate: number;
  domainStats: DomainStat[];
  years: number[];
}

interface ManualItem {
  id: string;
  title: string;
  content: string;
  version: string;
  status: string;
  domain: string | null;
  area: string | null;
  submittedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectReason: string | null;
  createdAt: string;
  updatedAt: string;
  approver?: { name: string | null; email: string | null } | null;
  versions?: { id: string; version: string; status: string; changeLog: string | null; createdAt: string }[];
}



interface FinalizationApproval {
  id: string;
  approverName: string;
  approverComment?: string | null;
  approvedAt: string;
}

interface Finalization {
  id?: string;
  status: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  approverComment?: string | null;
  approvals?: FinalizationApproval[];
}

interface FinalizeStats {
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  notAssessed: number;
  complianceRate: number;
}



// ============================================================
// 메인 컴포넌트
// ============================================================
export default function GapAnalysis() {
  // 공통 상태
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());
  const [availableYears, setAvailableYears] = useState<number[]>([new Date().getFullYear()]);
  const [activeTab, setActiveTab] = useState<'summary' | 'detail' | 'manual'>('summary');

  // Gap 데이터
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<GapSummary | null>(null);
  const [activeDomain, setActiveDomain] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ status: 'Y', evidence: '', assessment: '', remediation: '', operationStatus: '', certType: '', operationDetail: '', relatedDocs: '', evidenceRecords: '', managerName: '' });
  const [saving, setSaving] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [creatingYear, setCreatingYear] = useState(false);

  // ISMS Editor State (for detail tab)
  const [ismSearchQuery, setIsmSearchQuery] = useState('');
  const [ismDomainFilter, setIsmDomainFilter] = useState('all');
  const [ismStatusFilter, setIsmStatusFilter] = useState('all');
  const [selectedIsmsItemIndex, setSelectedIsmsItemIndex] = useState<number | null>(null);

  // 운영명세서 데이터
  const [manuals, setManuals] = useState<ManualItem[]>([]);
  const [selectedManual, setSelectedManual] = useState<ManualItem | null>(null);
  const [manualEditMode, setManualEditMode] = useState(false);
  const [manualForm, setManualForm] = useState({ title: '', content: '', version: '1.0' });
  const [savingManual, setSavingManual] = useState(false);
  const [isAddingApproval, setIsAddingApproval] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [finalization, setFinalization] = useState<Finalization | null>(null);
  const [finalizeForm, setFinalizeForm] = useState({ approverName: '', approverComment: '' });
  const [savingFinalize, setSavingFinalize] = useState(false);
  const [finalizeStats, setFinalizeStats] = useState<FinalizeStats | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);



  // ============================================================
  // 데이터 로딩
  // ============================================================
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ year: String(year) });

      const res = await fetch(`/api/unified-view?${params}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();

        // Gap 데이터 설정
        if (data.gapSummary) setSummary(data.gapSummary);
        if (data.gapDetail) setItems(data.gapDetail);
        if (data.gapSummary?.years?.length > 0) {
          setAvailableYears(data.gapSummary.years);
        }

        // 운영명세서 데이터 설정
        if (data.manuals) setManuals(data.manuals);


      }
    } catch { /* silently fail */ }
    setLoading(false);
  }, [year]);

  const loadFinalization = useCallback(async () => {
    try {
      const res = await fetch(`/api/manual/finalize?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        if (data.finalization) setFinalization(data.finalization);
        if (data.stats) setFinalizeStats(data.stats);
      }
    } catch { /* ignore */ }
  }, [year]);

  useEffect(() => {
    loadData();
    loadFinalization();
  }, [loadData, loadFinalization]);

  // ============================================================
  // Gap 관련 핸들러
  // ============================================================
  const handleCreateYear = async () => {
    const nextYear = new Date().getFullYear() + 1;
    const targetYear = window.prompt(`추가할 연도를 입력하세요 (최대: ${nextYear}년)`, String(nextYear));
    if (!targetYear) return;

    const yearNum = parseInt(targetYear);
    if (isNaN(yearNum) || yearNum < 2020 || yearNum > nextYear) {
      alert(`${2020} ~ ${nextYear} 사이의 연도를 입력해주세요.`);
      return;
    }

    setCreatingYear(true);
    try {
      const res = await fetch('/api/gap/create-year', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: yearNum }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        setYear(yearNum);
        loadData();
      } else {
        alert(data.message || '연도 생성에 실패했습니다.');
      }
    } catch {
      alert('연도 생성 중 오류가 발생했습니다.');
    }
    setCreatingYear(false);
  };

  const handleEdit = (item: ComplianceItem) => {
    const g = item.gap;
    setEditingId(item.id);
    setEditForm({
      status: g?.status || 'Y',
      evidence: g?.evidence || '',
      assessment: g?.assessment || '',
      remediation: g?.remediation || '',
      operationStatus: g?.operationStatus || '',
      certType: g?.certType || '',
      operationDetail: g?.operationDetail || '',
      relatedDocs: g?.relatedDocs || '',
      evidenceRecords: g?.evidenceRecords || '',
      managerName: g?.managerName || '',
    });
  };

  const handleSave = async (itemId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complianceItemId: itemId,
          year,
          status: editForm.status,
          operationStatus: editForm.operationStatus || null,
          certType: editForm.certType || null,
          operationDetail: editForm.operationDetail || null,
          relatedDocs: editForm.relatedDocs || null,
          evidenceRecords: editForm.evidenceRecords || null,
          evidence: editForm.evidence || null,
          assessment: editForm.assessment || null,
          remediation: editForm.remediation || null,
          managerName: editForm.managerName || null,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        loadData();
      }
    } catch { /* silently fail */ }
    setSaving(false);
  };

  // ============================================================
  // 운영명세서 핸들러
  // ============================================================
  const handleSaveManual = async () => {
    setSavingManual(true);
    try {
      const res = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedManual?.id,
          title: manualForm.title,
          content: manualForm.content,
          version: manualForm.version,
        }),
      });
      if (res.ok) {
        setManualEditMode(false);
        setSelectedManual(null);
        loadData();
      }
    } catch { /* ignore */ }
    setSavingManual(false);
  };

  const handleDeleteManual = async (id: string) => {
    if (!confirm('이 운영명세서를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/manual?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSelectedManual(null);
        loadData();
      }
    } catch { /* ignore */ }
  };

  const handleSaveFinalization = async (status: 'in_progress' | 'completed' | 'approved', addApproval?: boolean) => {
    setSavingFinalize(true);
    try {
      const res = await fetch('/api/manual/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          status,
          approvedBy: status === 'approved' ? finalizeForm.approverName : undefined,
          approverComment: status === 'approved' ? finalizeForm.approverComment : undefined,
          addApproval: addApproval ? {
            approverName: finalizeForm.approverName,
            approverComment: finalizeForm.approverComment,
          } : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setFinalization(data.finalization);
        setShowFinalizeModal(false);
        alert(addApproval ? '승인이 추가되었습니다.' : status === 'approved' ? '최종결제가 완료되었습니다.' : '상태가 변경되었습니다.');
      }
    } catch { /* ignore */ }
    setSavingFinalize(false);
  };

  // ============================================================
  // 계산된 값 (useMemo)
  // ============================================================
  const domains = useMemo(() => {
    const domainSet = new Set(items.map((i) => i.domain));
    return ['all', ...Array.from(domainSet)];
  }, [items]);

  const filteredItems = activeDomain === 'all'
    ? items
    : items.filter((i) => i.domain === activeDomain);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, Record<string, ComplianceItem[]>> = {};
    filteredItems.forEach((item) => {
      if (!groups[item.domain]) groups[item.domain] = {};
      if (!groups[item.domain][item.area]) groups[item.domain][item.area] = [];
      groups[item.domain][item.area].push(item);
    });
    return groups;
  }, [filteredItems]);

  const domainScores = useMemo(() => {
    const scores: { domain: string; score: number; y: number; p: number; n: number; total: number }[] = [];
    const domainMap: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      if (!domainMap[item.domain]) domainMap[item.domain] = [];
      domainMap[item.domain].push(item);
    });
    Object.entries(domainMap).forEach(([domain, domainItems]) => {
      const y = domainItems.filter(i => i.gap?.status === 'Y').length;
      const p = domainItems.filter(i => i.gap?.status === 'P').length;
      const n = domainItems.filter(i => i.gap?.status === 'N').length;
      const na = domainItems.filter(i => i.gap?.status === 'NA').length;
      const total = domainItems.length - na;
      const score = total > 0 ? Math.round(((y + p * 0.5) / total) * 100) : 0;
      scores.push({ domain: domain.substring(0, 8), score, y, p, n, total });
    });
    return scores;
  }, [items]);

  const radarData = useMemo(() => {
    return domainScores.map(d => ({
      domain: d.domain,
      score: d.score,
      fullMark: 100,
    }));
  }, [domainScores]);

  const pieData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: '이행(Y)', value: summary.compliant, color: '#22C55E' },
      { name: '부분이행(P)', value: summary.partial, color: '#EAB308' },
      { name: '미이행(N)', value: summary.nonCompliant, color: '#DC2626' },
      { name: '해당없음(NA)', value: summary.na, color: '#9CA3AF' },
      { name: '미평가', value: summary.notAssessed, color: '#D1D5DB' },
    ].filter(d => d.value > 0);
  }, [summary]);

  const ismsDomains = useMemo(() => {
    const domainSet = new Set(items.map(i => i.domain));
    return ['all', ...Array.from(domainSet)];
  }, [items]);

  const filteredIsmsItems = useMemo(() => {
    return items.filter(item => {
      const matchSearch = !ismSearchQuery ||
        item.code.toLowerCase().includes(ismSearchQuery.toLowerCase()) ||
        item.title.toLowerCase().includes(ismSearchQuery.toLowerCase());
      const matchDomain = ismDomainFilter === 'all' || item.domain === ismDomainFilter;
      const matchStatus = ismStatusFilter === 'all' || item.gap?.status === ismStatusFilter;
      return matchSearch && matchDomain && matchStatus;
    });
  }, [items, ismSearchQuery, ismDomainFilter, ismStatusFilter]);

  const getStatusBadge = (status: string | null) => {
    if (!status) return <Badge variant="neutral">미평가</Badge>;
    switch (status) {
      case 'Y': return <Badge variant="low">이행(Y)</Badge>;
      case 'P': return <Badge variant="medium">부분이행(P)</Badge>;
      case 'N': return <Badge variant="critical">미이행(N)</Badge>;
      case 'NA': return <Badge variant="neutral">해당없음(NA)</Badge>;
      default: return <Badge variant="neutral">미평가</Badge>;
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getManualStatusBadge = (status: string) => {
    switch (status) {
      case 'published': return <Badge variant="low">승인됨</Badge>;
      case 'submitted': return <Badge variant="medium">검토중</Badge>;
      case 'rejected': return <Badge variant="critical">반려됨</Badge>;
      default: return <Badge variant="neutral">임시저장</Badge>;
    }
  };

  // ============================================================
  // 로딩 상태
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-text-secondary">로딩 중...</p>
      </div>
    );
  }

  // ============================================================
  // 렌더링
  // ============================================================
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* 헤더 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4 border-[--border-default]">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">갭분석 & 운영명세서</h1>
          <p className="text-sm text-text-secondary mt-1">
            ISMS-P Gap 분석, 운영 현황, 운영명세서를 통합 관리하세요.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* 연도 선택 */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-[--text-secondary] font-medium">연도</label>
            <select
              value={year}
              onChange={(e) => { setYear(parseInt(e.target.value)); setEditingId(null); setSelectedManual(null); }}
              className="bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg px-3 py-1.5 text-xs font-medium outline-none focus:border-[--accent-cyan]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y} className="bg-[--bg-elevated]">{y}년</option>
              ))}
              {!availableYears.includes(year) && (
                <option value={year} className="bg-[--bg-elevated]">{year}년</option>
              )}
            </select>
            <button
              onClick={handleCreateYear}
              disabled={creatingYear}
              className="px-2.5 py-1.5 text-[10px] font-bold bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30 rounded-lg hover:bg-[--accent-cyan]/20 transition disabled:opacity-50"
            >
              {creatingYear ? '생성 중...' : '+ 연도 추가'}
            </button>
          </div>
          {/* 통제항목 관리 링크 */}
          <Link
            href="/gap/isms-manuals"
            className="px-3 py-1.5 text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30 rounded-lg hover:bg-purple-500/20 transition flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
            통제항목 관리
          </Link>
          {/* 탭 전환 */}
          <div className="flex bg-[--bg-elevated] p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'summary' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 분석 요약
            </button>
            <button
              onClick={() => setActiveTab('detail')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'detail' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 운영현황 작성
            </button>
            <button
              onClick={() => setActiveTab('manual')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'manual' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 운영명세서 검토및승인
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 탭 1: Gap 분석 요약 */}
      {/* ============================================================ */}
      {activeTab === 'summary' && summary && (
        <div className="space-y-6">
          {/* 종합 점수 카드 */}
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div
              className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0"
              style={{ border: `4px solid ${summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444'}` }}
            >
              <span className="text-3xl font-extrabold" style={{ color: summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444' }}>
                {summary.complianceRate}
              </span>
              <span className="text-[10px] text-[--text-muted] font-semibold uppercase">준수점수</span>
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-[--text-primary]">종합 컴플라이언스 이행 스코어</h3>
              <p className="text-xs text-[--text-secondary] leading-relaxed">
                미이행 상태의 통제 약점은 <strong className="text-[--accent-red] font-bold">{summary.nonCompliant}건</strong>이며,
                부분 이행 상태에서 이행 완료로 전이가 필요한 마일스톤은 <strong className="text-[--accent-yellow] font-bold">{summary.partial}건</strong>입니다.
              </p>
              <div className="flex gap-2 flex-wrap">
                <span className="text-[10px] bg-[--accent-green]/10 text-[--accent-green] font-semibold px-2 py-1 rounded border border-[--accent-green]/30">이행 완료: {summary.compliant}건</span>
                <span className="text-[10px] bg-[--accent-yellow]/10 text-[--accent-yellow] font-semibold px-2 py-1 rounded border border-[--accent-yellow]/30">부분 이행: {summary.partial}건</span>
                <span className="text-[10px] bg-[--accent-red]/10 text-[--accent-red] font-semibold px-2 py-1 rounded border border-[--accent-red]/30">미이행: {summary.nonCompliant}건</span>
                <span className="text-[10px] bg-[--bg-hover] text-[--text-secondary] font-semibold px-2 py-1 rounded border border-[--border-default]">해당없음: {summary.na}건</span>
              </div>
            </div>
          </div>

          {/* 차트 영역 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">상태 분포</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">도메인별 준수율</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={domainScores}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="domain" fontSize={10} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#00B4D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* 레이더 차트 */}
          {radarData.length > 2 && (
            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">도메인별 레이더 분석</h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="domain" fontSize={10} />
                  <PolarRadiusAxis domain={[0, 100]} />
                  <Radar name="준수율" dataKey="score" stroke="#00B4D8" fill="#00B4D8" fillOpacity={0.3} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* 요약 표 */}
          <Card>
            <h3 className="text-sm font-bold text-text-primary mb-3">ISMS 인증기준 대비 Gap 분석 요약 표</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center">
                <thead>
                  <tr className="bg-[--bg-elevated] text-[--text-muted] font-semibold border-b border-[--border-default]">
                    <th className="p-3 text-left">도메인</th>
                    <th className="p-3">영역</th>
                    <th className="p-3">전체</th>
                    <th className="p-3 text-[--accent-green]">Y</th>
                    <th className="p-3 text-[--accent-yellow]">P</th>
                    <th className="p-3 text-[--accent-red]">N</th>
                    <th className="p-3 text-[--text-muted]">NA</th>
                    <th className="p-3 font-bold">점수</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[--border-default]">
                  {Object.entries(groupedByDomain).map(([domain, areas]) =>
                    Object.entries(areas).map(([area, areaItems]) => {
                      const y = areaItems.filter((i) => i.gap?.status === 'Y').length;
                      const p = areaItems.filter((i) => i.gap?.status === 'P').length;
                      const n = areaItems.filter((i) => i.gap?.status === 'N').length;
                      const na = areaItems.filter((i) => i.gap?.status === 'NA').length;
                      const total = areaItems.length;
                      const valid = total - na > 0 ? total - na : total;
                      const score = valid > 0 ? Math.round(((y * 1.0 + p * 0.5) / valid) * 100) : 0;
                      return (
                        <tr key={`${domain}-${area}`} className="hover:bg-[--bg-hover]/40">
                          <td className="p-3 text-left font-bold text-[--text-primary]">{domain}</td>
                          <td className="p-3 text-left text-[--text-secondary]">{area}</td>
                          <td className="p-3 font-medium text-[--text-primary]">{total}</td>
                          <td className="p-3 font-bold text-[--accent-green]">{y}</td>
                          <td className="p-3 font-bold text-[--accent-yellow]">{p}</td>
                          <td className="p-3 font-bold text-[--accent-red]">{n}</td>
                          <td className="p-3 text-[--text-muted]">{na}</td>
                          <td className="p-3 font-extrabold text-sm" style={{ color: score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444' }}>{Math.min(score, 100)}점</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium text-text-primary">인증 준비도</h3>
              <span className="text-2xl font-bold text-brand-primary">{summary.complianceRate}%</span>
            </div>
            <ProgressBar progress={summary.complianceRate} label="충족률" />
            <div className="mt-3 text-sm text-text-secondary">
              미평가 항목: {summary.notAssessed}개
            </div>
          </Card>


        </div>
      )}

      {/* ============================================================ */}
      {/* 탭 2: Gap 운영현황 (ISMS 운영명세서 에디터) */}
      {/* ============================================================ */}
      {activeTab === 'detail' && (() => {
        const yCount = items.filter(i => i.gap?.status === 'Y').length;
        const pCount = items.filter(i => i.gap?.status === 'P').length;
        const nCount = items.filter(i => i.gap?.status === 'N').length;
        const naCount = items.filter(i => i.gap?.status === 'NA').length;
        const assessedCount = yCount + pCount + nCount + naCount;
        const complianceScore = assessedCount > 0 ? Math.round((yCount / assessedCount) * 100) : 0;
        const selectedIsmsItem = selectedIsmsItemIndex !== null ? filteredIsmsItems[selectedIsmsItemIndex] : null;

        const handleIsmsSave = async () => {
          if (!selectedIsmsItem) return;
          setSaving(true);
          try {
            const res = await fetch('/api/gap', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                complianceItemId: selectedIsmsItem.id,
                year,
                status: editForm.status,
                operationStatus: editForm.operationStatus || null,
                certType: editForm.certType || null,
                operationDetail: editForm.operationDetail || null,
                relatedDocs: editForm.relatedDocs || null,
                evidenceRecords: editForm.evidenceRecords || null,
                evidence: editForm.evidence || null,
                assessment: editForm.assessment || null,
                remediation: editForm.remediation || null,
                managerName: editForm.managerName || null,
              }),
            });
            const data = await res.json();
            if (res.ok) {
              loadData();
              alert('저장되었습니다.');
            } else {
              if (data.upgrade) {
                setShowUpgradeModal(true);
              } else {
                alert(data.message || '저장에 실패했습니다.');
              }
            }
          } catch { alert('저장 중 오류가 발생했습니다.'); }
          setSaving(false);
        };

        const selectIsmsItem = (index: number) => {
          setSelectedIsmsItemIndex(index);
          const item = filteredIsmsItems[index];
          if (item) {
            setEditForm({
              status: item.gap?.status || 'Y',
              operationStatus: item.gap?.operationStatus || '',
              certType: item.gap?.certType || 'ISMS 예비인증',
              operationDetail: item.gap?.operationDetail || '',
              relatedDocs: item.gap?.relatedDocs || '',
              evidenceRecords: item.gap?.evidenceRecords || '',
              evidence: item.gap?.evidence || '',
              assessment: item.gap?.assessment || '',
              remediation: item.gap?.remediation || '',
              managerName: item.gap?.managerName || '',
            });
          }
        };

        return (
          <div className="space-y-4">
            {/* 대시보드 통계 */}
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 flex flex-col md:flex-row items-center gap-6">
              <div className="flex-grow w-full">
                <p className="text-[10px] text-[--text-muted] font-bold mb-2 uppercase tracking-wider">실시간 인증 수립율 통계</p>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5 text-center">
                    <span className="text-[10px] font-bold text-emerald-400 block">이행 완료 (Y)</span>
                    <div className="text-lg font-extrabold text-emerald-400 mt-0.5">{yCount}</div>
                  </div>
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5 text-center">
                    <span className="text-[10px] font-bold text-amber-400 block">부분 결여 (P)</span>
                    <div className="text-lg font-extrabold text-amber-400 mt-0.5">{pCount}</div>
                  </div>
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-center">
                    <span className="text-[10px] font-bold text-red-400 block">미이행 (N)</span>
                    <div className="text-lg font-extrabold text-red-400 mt-0.5">{nCount}</div>
                  </div>
                  <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-2.5 text-center">
                    <span className="text-[10px] font-bold text-[--text-muted] block">해당없음 (NA)</span>
                    <div className="text-lg font-extrabold text-[--text-secondary] mt-0.5">{naCount}</div>
                  </div>
                  <div className="bg-[--accent-cyan]/10 border border-[--accent-cyan]/30 rounded-lg p-2.5 text-center col-span-2 md:col-span-1">
                    <span className="text-[10px] font-bold text-[--accent-cyan] block">종합 완수율</span>
                    <div className="text-lg font-extrabold text-[--accent-cyan] mt-0.5">{complianceScore}%</div>
                  </div>
                </div>
              </div>
              {/* 미니 도넛 차트 */}
              <div className="w-24 h-24 shrink-0 hidden md:flex items-center justify-center">
                <svg viewBox="0 0 36 36" className="w-full h-full">
                  <circle cx="18" cy="18" r="15.915" fill="none" stroke="var(--bg-elevated)" strokeWidth="3" />
                  {assessedCount > 0 && (
                    <>
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#10B981" strokeWidth="3" strokeDasharray={`${(yCount / assessedCount) * 100} 100`} strokeDashoffset="25" />
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F59E0B" strokeWidth="3" strokeDasharray={`${(pCount / assessedCount) * 100} 100`} strokeDashoffset={`${25 - (yCount / assessedCount) * 100}`} />
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#EF4444" strokeWidth="3" strokeDasharray={`${(nCount / assessedCount) * 100} 100`} strokeDashoffset={`${25 - ((yCount + pCount) / assessedCount) * 100}`} />
                    </>
                  )}
                  <text x="18" y="18" textAnchor="middle" dominantBaseline="central" className="text-[8px] font-bold fill-[--text-primary]">{complianceScore}%</text>
                </svg>
              </div>
            </div>

            {/* 마스터-디테일 분할 레이아웃 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 좌측: 마스터 리스트 */}
              <div className="lg:col-span-5 bg-[--bg-surface] border border-[--border-default] rounded-xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
                {/* 필터 헤더 */}
                <div className="p-3 border-b border-[--border-default] bg-[--bg-elevated] space-y-2">
                  <input
                    type="text"
                    value={ismSearchQuery}
                    onChange={(e) => setIsmSearchQuery(e.target.value)}
                    placeholder="ID 또는 통제항목명 검색..."
                    className="w-full text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg px-3 py-2 outline-none focus:border-[--accent-cyan]"
                  />
                  <div className="flex gap-2">
                    <select
                      value={ismDomainFilter}
                      onChange={(e) => setIsmDomainFilter(e.target.value)}
                      className="flex-1 text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg px-2 py-1.5 outline-none focus:border-[--accent-cyan]"
                    >
                      <option value="all">전체 도메인</option>
                      {ismsDomains.filter(d => d !== 'all').map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <select
                      value={ismStatusFilter}
                      onChange={(e) => setIsmStatusFilter(e.target.value)}
                      className="text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg px-2 py-1.5 outline-none focus:border-[--accent-cyan]"
                    >
                      <option value="all">전체 상태</option>
                      <option value="Y">Y (이행)</option>
                      <option value="P">P (미흡)</option>
                      <option value="N">N (미이행)</option>
                      <option value="NA">NA (비대상)</option>
                    </select>
                  </div>
                </div>

                {/* 스크롤 리스트 */}
                <div className="flex-grow overflow-y-auto divide-y divide-[--border-default]">
                  {filteredIsmsItems.length === 0 ? (
                    <div className="p-8 text-center text-[--text-muted] text-xs">검색 결과가 없습니다.</div>
                  ) : (
                    filteredIsmsItems.map((item, index) => {
                      const isActive = selectedIsmsItemIndex === index;
                      const statusColor = item.gap?.status === 'Y' ? 'text-emerald-400' : item.gap?.status === 'P' ? 'text-amber-400' : item.gap?.status === 'N' ? 'text-red-400' : 'text-[--text-muted]';
                      return (
                        <div
                          key={item.id}
                          onClick={() => selectIsmsItem(index)}
                          className={`px-3 py-2.5 flex justify-between items-center cursor-pointer transition text-xs ${isActive ? 'bg-[--accent-cyan]/10 border-l-2 border-[--accent-cyan]' : 'hover:bg-[--bg-hover]/40 border-l-2 border-transparent'}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-[--text-primary]">{item.code}</span>
                            </div>
                            <h4 className="font-medium text-[--text-secondary] truncate mt-0.5">{item.title}</h4>
                          </div>
                          <span className={`font-bold text-[10px] ml-2 shrink-0 ${statusColor}`}>{item.gap?.status || '-'}</span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* 리스트 푸터 */}
                <div className="p-2 border-t border-[--border-default] bg-[--bg-elevated] text-[10px] text-[--text-muted] flex justify-between">
                  <span>총 {items.length}개 중 {filteredIsmsItems.length}개 표시</span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                    자동 저장
                  </span>
                </div>
              </div>

              {/* 우측: 상세 에디터 */}
              <div className="lg:col-span-7 bg-[--bg-surface] border border-[--border-default] rounded-xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
                {selectedIsmsItem ? (
                  <>
                    <div className="flex-grow overflow-y-auto p-5 space-y-4">
                      {/* 항목 헤더 */}
                      <div className="border-b border-[--border-default] pb-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[--accent-cyan]/20 text-[--accent-cyan]">{selectedIsmsItem.code}</span>
                          <span className="text-[10px] text-[--text-muted]">{selectedIsmsItem.domain} → {selectedIsmsItem.area}</span>
                        </div>
                        <h3 className="text-sm font-bold text-[--text-primary]">{selectedIsmsItem.title}</h3>
                      </div>

                      {/* 가이드라인 */}
                      <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-3 text-xs text-[--text-secondary] leading-relaxed">
                        <p className="font-bold text-[--text-primary] mb-1">📌 인증기준 통제 상세요구사항:</p>
                        <p className="whitespace-pre-wrap">{selectedIsmsItem.description || selectedIsmsItem.requirement || '상세 설명 없음'}</p>
                      </div>

                      {/* 입력 필드 */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-[--text-muted] mb-1">① 운영여부</label>
                          <div className="flex gap-1.5">
                            {['Y', 'P', 'N', 'NA'].map(s => (
                              <button
                                key={s}
                                onClick={() => setEditForm({ ...editForm, status: s })}
                                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition ${editForm.status === s
                                  ? s === 'Y' ? 'bg-emerald-500 text-white' : s === 'P' ? 'bg-amber-500 text-white' : s === 'N' ? 'bg-red-500 text-white' : 'bg-gray-500 text-white'
                                  : 'bg-[--bg-elevated] text-[--text-secondary] border border-[--border-default]'
                                  }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[--text-muted] mb-1">② 인증 구분</label>
                          <input type="text" value={editForm.certType} readOnly className="w-full bg-[--bg-elevated] text-[--text-muted] border border-[--border-default] rounded-lg p-2 text-xs" />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-[10px] font-bold text-[--text-muted]">③ 실제 운영현황 (5W1H)</label>
                          <button
                            onClick={() => {
                              const template = `[누가 - 담당 직무 기재]\n정보보호담당자는\n\n[언제 - 주기 기재]\n매월 초(또는 연 1회)에\n\n[어디서 - 환경 기재]\n사내 인프라 관리 영역에서\n\n[무엇을 - 관리 대상]\n관련 시스템을 점검하고\n\n[어떻게 - 프로세스 기술]\n점검 체크리스트에 의거하여 승인 이력을 도출하고 경영진 승인 절차를 완료하고 있음.`;
                              setEditForm({ ...editForm, operationDetail: template });
                            }}
                            className="text-[10px] text-[--accent-cyan] hover:underline"
                          >
                            💡 템플릿 삽입
                          </button>
                        </div>
                        <textarea
                          value={editForm.operationDetail}
                          onChange={(e) => setEditForm({ ...editForm, operationDetail: e.target.value })}
                          rows={6}
                          placeholder="누가, 언제, 어디서, 무엇을, 왜, 어떻게 작업했는지 구체적으로 기재하세요."
                          className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] leading-relaxed"
                        />
                        <p className="text-[10px] text-[--text-muted] text-right mt-0.5">글자 수: {(editForm.operationDetail || '').length}자</p>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[--text-muted] mb-1">④ 관련문서</label>
                        <textarea
                          value={editForm.relatedDocs}
                          onChange={(e) => setEditForm({ ...editForm, relatedDocs: e.target.value })}
                          rows={2}
                          placeholder="사내 규정, 지침, 세부 조항 및 장/절 번호 포함"
                          className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[--text-muted] mb-1">⑤ 기록 (증적자료)</label>
                        <textarea
                          value={editForm.evidenceRecords}
                          onChange={(e) => setEditForm({ ...editForm, evidenceRecords: e.target.value })}
                          rows={2}
                          placeholder="심사 시 제출할 실제 이행 증적자료 파일명"
                          className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                        />
                      </div>
                    </div>

                    {/* 하단 네비게이션 */}
                    <div className="p-3 border-t border-[--border-default] bg-[--bg-elevated] flex justify-between items-center">
                      <button
                        onClick={() => selectedIsmsItemIndex !== null && selectedIsmsItemIndex > 0 && selectIsmsItem(selectedIsmsItemIndex - 1)}
                        disabled={selectedIsmsItemIndex === null || selectedIsmsItemIndex === 0}
                        className="px-3 py-1.5 border border-[--border-default] hover:bg-[--bg-hover] text-[--text-secondary] text-[10px] font-bold rounded-lg transition disabled:opacity-30"
                      >
                        ◀ 이전
                      </button>
                      <span className="text-[10px] text-[--text-muted]">{selectedIsmsItemIndex !== null ? `${selectedIsmsItemIndex + 1} / ${filteredIsmsItems.length}` : '0 / 0'}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => selectedIsmsItemIndex !== null && selectedIsmsItemIndex < filteredIsmsItems.length - 1 && selectIsmsItem(selectedIsmsItemIndex + 1)}
                          disabled={selectedIsmsItemIndex === null || selectedIsmsItemIndex >= filteredIsmsItems.length - 1}
                          className="px-3 py-1.5 border border-[--border-default] hover:bg-[--bg-hover] text-[--text-secondary] text-[10px] font-bold rounded-lg transition disabled:opacity-30"
                        >
                          다음 ▶
                        </button>
                        <button
                          onClick={handleIsmsSave}
                          disabled={saving}
                          className="px-4 py-1.5 bg-[--accent-cyan] hover:bg-[--accent-cyan]/80 text-white text-[10px] font-bold rounded-lg transition disabled:opacity-50"
                        >
                          {saving ? '저장 중...' : '💾 저장'}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-grow flex items-center justify-center text-[--text-muted] text-sm">
                    <div className="text-center">
                      <p className="text-3xl mb-2">📝</p>
                      <p>좌측 목록에서 통제항목을 선택하세요</p>
                      <p className="text-[10px] mt-1">ISMS-P 80개 주요확인사항 상세현황을 편집할 수 있습니다</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {activeTab === 'manual' && (() => {
        const yCount = items.filter(i => i.gap?.status === 'Y').length;
        const pCount = items.filter(i => i.gap?.status === 'P').length;
        const nCount = items.filter(i => i.gap?.status === 'N').length;
        const naCount = items.filter(i => i.gap?.status === 'NA').length;
        const assessed = yCount + pCount + nCount + naCount;
        const score = assessed > 0 ? Math.round((yCount / assessed) * 100) : 0;
        const writtenCount = items.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;

        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-lg font-bold text-[--text-primary]">📋 운영명세서 최종결제</h2>
                <p className="text-xs text-[--text-secondary] mt-1">Gap 상세 결과에서 작성한 운영현황을 검토하고 최종 승인합니다.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setIsAddingApproval(true);
                    setFinalizeForm({ approverName: '', approverComment: '' });
                    setShowFinalizeModal(true);
                  }}
                  className="px-4 py-2 bg-[--accent-cyan] text-white text-xs font-bold rounded-lg hover:bg-[--accent-cyan]/80 transition"
                >
                  + 승인 추가
                </button>
                {finalization?.status !== 'approved' && (
                  <button
                    onClick={() => {
                      setIsAddingApproval(false);
                      setFinalizeForm({ approverName: finalization?.approvedBy || '', approverComment: finalization?.approverComment || '' });
                      setShowFinalizeModal(true);
                    }}
                    className="px-4 py-2 bg-emerald-500/20 text-emerald-400 text-xs font-bold rounded-lg border border-emerald-500/30 hover:bg-emerald-500/30 transition"
                  >
                    최종승인
                  </button>
                )}
              </div>
            </div>

            {finalization?.status === 'approved' && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs">
                <p className="font-bold text-emerald-400">✅ 최종결제 완료</p>
                <p className="text-emerald-300/70 mt-0.5">승인자: {finalization.approvedBy} · {finalization.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}</p>
                {finalization.approverComment && <p className="text-emerald-300/60 mt-0.5">코멘트: {finalization.approverComment}</p>}
              </div>
            )}

            {finalization?.approvals && finalization.approvals.length > 0 && (
              <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4">
                <h3 className="text-sm font-bold text-[--text-primary] mb-3">승인 이력 ({finalization.approvals.length}건)</h3>
                <div className="space-y-2">
                  {finalization.approvals.map((approval) => (
                    <div key={approval.id} className="flex items-start gap-3 p-3 bg-[--bg-elevated] rounded-lg border border-[--border-default]">
                      <div className="w-8 h-8 rounded-full bg-[--accent-cyan]/20 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-[--accent-cyan]">{approval.approverName.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[--text-primary]">{approval.approverName}</span>
                          <span className="text-[10px] text-[--text-muted]">·</span>
                          <span className="text-[10px] text-[--text-muted]">{new Date(approval.approvedAt).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        {approval.approverComment && (
                          <p className="text-[11px] text-[--text-secondary] mt-1">{approval.approverComment}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-5">
              <h3 className="text-sm font-bold text-[--text-primary] mb-4">운영명세서 작성 현황 요약</h3>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-3 text-center">
                  <span className="text-[10px] font-bold text-[--text-muted] block">전체 항목</span>
                  <div className="text-xl font-extrabold text-[--text-primary]">{items.length}</div>
                </div>
                <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-3 text-center">
                  <span className="text-[10px] font-bold text-[--text-muted] block">작성 완료</span>
                  <div className="text-xl font-extrabold text-[--accent-cyan]">{writtenCount}</div>
                  <span className="text-[9px] text-[--text-muted]">{items.length > 0 ? Math.round((writtenCount / items.length) * 100) : 0}%</span>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 text-center">
                  <span className="text-[10px] font-bold text-emerald-400 block">이행(Y)</span>
                  <div className="text-xl font-extrabold text-emerald-400">{yCount}</div>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-center">
                  <span className="text-[10px] font-bold text-amber-400 block">부분이행(P)</span>
                  <div className="text-xl font-extrabold text-amber-400">{pCount}</div>
                </div>
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
                  <span className="text-[10px] font-bold text-red-400 block">미이행(N)</span>
                  <div className="text-xl font-extrabold text-red-400">{nCount}</div>
                </div>
                <div className="bg-[--accent-cyan]/10 border border-[--accent-cyan]/30 rounded-lg p-3 text-center">
                  <span className="text-[10px] font-bold text-[--accent-cyan] block">준수율</span>
                  <div className="text-xl font-extrabold text-[--accent-cyan]">{score}%</div>
                </div>
              </div>
            </div>

            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl overflow-hidden">
              <div className="px-5 py-3 bg-[--bg-elevated] border-b border-[--border-default]">
                <h3 className="text-xs font-bold text-[--text-primary]">전체 통제항목 운영현황 ({items.length}개)</h3>
              </div>
              <div className="divide-y divide-[--border-default] max-h-[500px] overflow-y-auto">
                {items.map((item) => {
                  const st = item.gap?.status;
                  const hasContent = item.gap?.operationDetail && item.gap.operationDetail.trim().length > 0;
                  const statusBg = st === 'Y' ? 'bg-emerald-500' : st === 'P' ? 'bg-amber-500' : st === 'N' ? 'bg-red-500' : 'bg-gray-500';
                  return (
                    <div key={item.id} className="px-5 py-3 flex items-center gap-4 text-xs hover:bg-[--bg-hover]/30 transition">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${statusBg}`} />
                      <span className="font-mono font-bold text-[--text-muted] w-14 shrink-0">{item.code}</span>
                      <span className="font-medium text-[--text-primary] flex-1 truncate">{item.title}</span>
                      {hasContent ? (
                        <span className="text-[10px] text-[--accent-cyan] shrink-0">✓ 작성됨</span>
                      ) : (
                        <span className="text-[10px] text-[--text-muted] shrink-0">미작성</span>
                      )}
                      <span className={`font-bold shrink-0 ${st === 'Y' ? 'text-emerald-400' : st === 'P' ? 'text-amber-400' : st === 'N' ? 'text-red-400' : 'text-[--text-muted]'}`}>
                        {st || '-'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {showFinalizeModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => { setShowFinalizeModal(false); setIsAddingApproval(false); }}>
                <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between p-4 border-b border-[--border-default]">
                    <h3 className="font-bold text-[--text-primary]">최종결제 승인</h3>
                    <button onClick={() => { setShowFinalizeModal(false); setIsAddingApproval(false); }} className="text-[--text-muted] hover:text-[--text-primary] text-xl">&times;</button>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                      <div className="p-2 bg-emerald-500/10 rounded"><span className="text-emerald-400 font-bold">{yCount}건 이행</span></div>
                      <div className="p-2 bg-amber-500/10 rounded"><span className="text-amber-400 font-bold">{pCount}건 부분이행</span></div>
                      <div className="p-2 bg-red-500/10 rounded"><span className="text-red-400 font-bold">{nCount}건 미이행</span></div>
                    </div>
                    <div className="p-3 bg-[--bg-elevated] rounded-lg text-xs space-y-1">
                      <div className="flex justify-between"><span className="text-[--text-muted]">평가 완료</span><span className="font-bold text-[--text-primary]">{assessed}/{items.length}</span></div>
                      <div className="flex justify-between"><span className="text-[--text-muted]">준수율</span><span className="font-bold text-[--accent-cyan]">{score}%</span></div>
                      <div className="flex justify-between"><span className="text-[--text-muted]">작성 완료</span><span className="font-bold text-[--accent-cyan]">{writtenCount}/{items.length}</span></div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[--text-secondary] mb-1">책임자 이름</label>
                      <input type="text" value={finalizeForm.approverName} onChange={e => setFinalizeForm({ ...finalizeForm, approverName: e.target.value })} className="w-full bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg p-2.5 text-sm" placeholder="책임자 이름을 입력하세요" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[--text-secondary] mb-1">코멘트</label>
                      <textarea value={finalizeForm.approverComment} onChange={e => setFinalizeForm({ ...finalizeForm, approverComment: e.target.value })} className="w-full bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg p-2.5 text-sm" rows={3} placeholder="검토 의견을 입력하세요" />
                    </div>
                    <div className="flex gap-2 justify-end pt-2">
                      <button onClick={() => setShowFinalizeModal(false)} className="px-4 py-2 border border-[--border-default] text-[--text-secondary] text-xs font-bold rounded-lg hover:bg-[--bg-hover] transition">취소</button>
                      <button onClick={() => handleSaveFinalization('approved', isAddingApproval)} disabled={savingFinalize} className="px-4 py-2 bg-[--accent-cyan] text-white text-xs font-bold rounded-lg hover:bg-[--accent-cyan]/80 transition disabled:opacity-50">
                        {savingFinalize ? '처리 중...' : isAddingApproval ? '승인 추가' : '최종결제 완료'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 업그레이드 모달 */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="text-center">
              <div className="w-16 h-16 bg-[--accent-cyan]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔒</span>
              </div>
              <h3 className="text-lg font-bold text-[--text-primary] mb-2">Pro 플랜 업그레이드 필요</h3>
              <p className="text-sm text-[--text-secondary] mb-6">
                Gap 분석 기능은 <span className="font-bold text-[--accent-cyan]">Pro 플랜 이상</span>에서 사용 가능합니다.<br />
                전문적인 ISMS-P 진단을 위해 업그레이드하세요.
              </p>
              <div className="bg-[--bg-elevated] border border-[--border-default] rounded-xl p-4 mb-6 text-left">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">⭐</span>
                  <div>
                    <p className="font-bold text-[--text-primary]">Pro 플랜</p>
                    <p className="text-xs text-[--text-muted]">$69/월</p>
                  </div>
                </div>
                <ul className="text-xs text-[--text-secondary] space-y-1.5">
                  <li>✅ Gap 분석 전체 기능</li>
                  <li>✅ AI 취약점 스캔</li>
                  <li>✅ 운영명세서 관리</li>
                  <li>✅ 보고서 다운로드</li>
                </ul>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1 px-4 py-2.5 border border-[--border-default] text-[--text-secondary] text-sm font-bold rounded-lg hover:bg-[--bg-hover] transition"
                >
                  나중에
                </button>
                <a
                  href="https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-4 py-2.5 bg-[--accent-cyan] text-white text-sm font-bold rounded-lg hover:bg-[--accent-cyan]/80 transition text-center"
                >
                  Pro 플랜 업그레이드
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

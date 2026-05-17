'use client';
import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import {
  Target, CheckCircle, AlertTriangle, Activity, FileCheck, User,
  Clock, RefreshCw, Save, Loader2, Search, Edit3, FileText, X, ChevronDown, ChevronUp,
  BarChart3, TrendingUp, ClipboardCheck, Download, Upload, Trash2, Plus,
  FolderOpen, Calendar, Eye, Lock, ArrowUpRight, AlertCircle, Shield,
} from 'lucide-react';

interface GapItem {
  id: string;
  controlArea: string;
  controlItem: string;
  detail: string;
  description: string;
  status: 'Y' | 'N' | 'NA';
  assessment: string;
  content: string | null;
  riskScore: number;
  riskCategory: string;
  actionPlan: string | null;
  assignedTo: string | null;
  dueDate: string | null;
  evidences: Evidence[];
}

interface Evidence {
  id: string;
  fileName: string;
  fileKey: string | null;
  fileSize: number;
  mimeType: string;
  year: number;
  description: string | null;
  createdAt: string;
}

const CONTROL_AREAS = ['관리체계', '보호대책', '개인정보처리'];
const STATUS_OPTIONS = ['Y', 'N', 'NA'];

// ISMS-P Gap Analysis 기준 항목들
const DEFAULT_GAP_ITEMS: Omit<GapItem, 'id' | 'evidences'>[] = [
  { controlArea: '관리체계', controlItem: 'A.5', detail: 'A.5.1', description: '경영진의 참여', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '관리체계', controlItem: 'A.5', detail: 'A.5.2', description: '조직의 정책 및 책임', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '관리체계', controlItem: 'A.5', detail: 'A.5.3', description: '정보보호 교육', status: 'N', assessment: 'Non-Compliant', content: null, riskScore: 12, riskCategory: 'CRITICAL', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '관리체계', controlItem: 'A.5', detail: 'A.5.4', description: '정보보호 지침 및 절차', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '관리체계', controlItem: 'A.6', detail: 'A.6.1', description: '접근 통제', status: 'N', assessment: 'Non-Compliant', content: null, riskScore: 8, riskCategory: 'HIGH', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '관리체계', controlItem: 'A.6', detail: 'A.6.2', description: '정보자산의 식별', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '보호대책', controlItem: 'B.3', detail: 'B.3.1', description: '접근 제어', status: 'N', assessment: 'Non-Compliant', content: null, riskScore: 9, riskCategory: 'HIGH', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '보호대책', controlItem: 'B.3', detail: 'B.3.2', description: '로그 관리', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '보호대책', controlItem: 'B.4', detail: 'B.4.1', description: '물리적 보안', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '개인정보처리', controlItem: 'C.1', detail: 'C.1.1', description: '개인정보 수집', status: 'Y', assessment: 'Compliant', content: null, riskScore: 0, riskCategory: 'LOW', actionPlan: null, assignedTo: null, dueDate: null },
  { controlArea: '개인정보처리', controlItem: 'C.1', detail: 'C.1.2', description: '개인정보 처리 기준', status: 'N', assessment: 'Non-Compliant', content: null, riskScore: 6, riskCategory: 'MEDIUM', actionPlan: null, assignedTo: null, dueDate: null },
];

export default function GapAnalysisPage() {
  const { data: session } = useSession();
  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremium = userPlan === 'PREMIUM';
  const [gapItems, setGapItems] = useState<GapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<GapItem | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [selectedYear, setSelectedYear] = useState(2026);
  const [showEvidenceModal, setShowEvidenceModal] = useState<string | null>(null);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [uploading, setUploading] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => { 
    fetchGapItems();
  }, [selectedYear]);

  const fetchGapItems = async () => {
    try {
      // 실제 API 연동 시: const res = await fetch(`/api/v1/gap-analysis/reports?year=${selectedYear}`);
      // 현재는 mock 데이터 사용
      const items = DEFAULT_GAP_ITEMS.map((item, idx) => ({
        ...item,
        id: `gap-${idx + 1}`,
        evidences: [],
      }));
      setGapItems(items);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const updateGapItem = useCallback(async (id: string, data: any) => {
    setSaving(id);
    try {
      // 실제 API 연동 시: await fetch(`/api/v1/gap-analysis/items/${id}`, { method: 'PUT', ... });
      setGapItems(prev => prev.map(item => item.id === id ? { ...item, ...data } : item));
    } catch { }
    finally { setSaving(null); }
  }, []);

  const openEdit = (item: GapItem) => {
    setEditingItem(item);
    setEditForm({
      status: item.status,
      content: item.content || '',
      actionPlan: item.actionPlan || '',
      assignedTo: item.assignedTo || '',
      dueDate: item.dueDate || '',
    });
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    const assessment = editForm.status === 'Y' ? 'Compliant' : editForm.status === 'N' ? 'Non-Compliant' : 'N/A';
    const riskScore = editForm.status === 'N' ? 12 : 0;
    const riskCategory = editForm.status === 'N' ? 'HIGH' : 'LOW';
    await updateGapItem(editingItem.id, { ...editForm, assessment, riskScore, riskCategory });
    setEditingItem(null);
  };

  const toggleArea = (area: string) => {
    setExpandedAreas(prev => {
      const next = new Set(prev);
      if (next.has(area)) next.delete(area);
      else next.add(area);
      return next;
    });
  };

  const executeAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/v1/gap-analysis/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: selectedYear, controlArea: '전체' }),
      });
      const data = await res.json();
      if (data.success) {
        setReportId(data.reportId);
        alert('Gap Analysis 가 완료되었습니다!');
        fetchGapItems();
      }
    } catch (err) { console.error(err); alert('분석 실행 중 오류가 발생했습니다.'); }
    finally { setAnalyzing(false); }
  };

  const openEvidenceModal = async (itemId: string) => {
    setShowEvidenceModal(itemId);
    try {
      const res = await fetch(`/api/v1/gap-analysis/evidence?reportId=${itemId}`);
      if (res.ok) {
        const data = await res.json();
        setEvidences(data.evidences || []);
      }
    } catch (err) { console.error(err); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !showEvidenceModal) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('reportId', showEvidenceModal);
      const res = await fetch('/api/v1/gap-analysis/evidence', { method: 'POST', body: formData });
      if (res.ok) {
        openEvidenceModal(showEvidenceModal);
      }
    } catch (err) { console.error(err); }
    finally { setUploading(false); }
  };

  const deleteEvidence = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/v1/gap-analysis/evidence?id=${id}`, { method: 'DELETE' });
      if (res.ok) openEvidenceModal(showEvidenceModal!);
    } catch (err) { console.error(err); }
  };

  const downloadPdf = async () => {
    if (!reportId) { alert('먼저 Gap Analysis 를 실행해주세요.'); return; }
    try {
      const res = await fetch(`/api/v1/gap-analysis/reports/${reportId}/pdf`, { method: 'POST' });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gap-analysis-report-${reportId}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) { console.error(err); alert('PDF 다운로드 중 오류가 발생했습니다.'); }
  };

  const groupedByArea = gapItems.reduce((acc, item) => {
    if (!acc[item.controlArea]) acc[item.controlArea] = {};
    if (!acc[item.controlArea][item.controlItem]) acc[item.controlArea][item.controlItem] = [];
    acc[item.controlArea][item.controlItem].push(item);
    return acc;
  }, {} as Record<string, Record<string, GapItem[]>>);

  const totalItems = gapItems.length;
  const compliantCount = gapItems.filter(s => s.status === 'Y').length;
  const nonCompliantCount = gapItems.filter(s => s.status === 'N').length;
  const naCount = gapItems.filter(s => s.status === 'NA').length;
  const complianceRate = totalItems > 0 ? Math.round((compliantCount / totalItems) * 100) : 0;
  const avgRiskScore = totalItems > 0 ? (gapItems.reduce((sum, i) => sum + i.riskScore, 0) / totalItems).toFixed(1) : '0.0';

  if (loading) return (
    <div className="space-y-6 p-6">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
      <div className="grid gap-4 md:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-800" />)}</div>
    </div>
  );

  if (!isPremium) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-500/10">
            <Lock className="h-8 w-8 text-yellow-500" />
          </div>
          <h2 className="mb-2 text-xl font-bold text-white">PREMIUM 전용 기능</h2>
          <p className="mb-6 text-slate-400">Gap Analysis 는 PREMIUM 플랜에서만 사용 가능합니다.</p>
          <a href="/billing" className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-6 py-3 font-medium text-white hover:bg-cyan-500">
            플랜 업그레이드하기 <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Target className="h-8 w-8 text-cyan-400" />
              Gap Analysis
            </h1>
            <p className="mt-2 text-slate-400">ISMS-P 인증 기준 준수성 평가 및 격차 분석</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white">
              {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}년</option>)}
            </select>
            <button onClick={executeAnalysis} disabled={analyzing}
              className="flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
              {analyzing ? '분석 중...' : 'Gap Analysis 실행'}
            </button>
            <button onClick={downloadPdf}
              className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500">
              <Download className="h-4 w-4" /> PDF 다운로드
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/5 border border-cyan-500/30 p-5">
            <div className="text-sm text-cyan-400 mb-2">준수율</div>
            <p className="text-4xl font-bold text-white">{complianceRate}%</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-green-500/20 to-green-600/5 border border-green-500/30 p-5">
            <div className="text-sm text-green-400 mb-2">준수 (Y)</div>
            <p className="text-4xl font-bold text-green-400">{compliantCount}<span className="text-lg text-slate-500">/{totalItems}</span></p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-red-500/20 to-red-600/5 border border-red-500/30 p-5">
            <div className="text-sm text-red-400 mb-2">비준수 (N)</div>
            <p className="text-4xl font-bold text-red-400">{nonCompliantCount}</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-yellow-500/20 to-yellow-600/5 border border-yellow-500/30 p-5">
            <div className="text-sm text-yellow-400 mb-2">해당없음 (NA)</div>
            <p className="text-4xl font-bold text-yellow-400">{naCount}</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-orange-500/20 to-orange-600/5 border border-orange-500/30 p-5">
            <div className="text-sm text-orange-400 mb-2">평균 위험점수</div>
            <p className="text-4xl font-bold text-orange-400">{avgRiskScore}</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            placeholder="통제항목 검색..."
            className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>

        {/* Control Areas */}
        <div className="space-y-4">
          {CONTROL_AREAS.map(area => {
            const items = groupedByArea[area] || {};
            const areaStmts = Object.values(items).flat();
            if (searchTerm && !areaStmts.some(s => 
              s.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
              s.detail.toLowerCase().includes(searchTerm.toLowerCase())
            )) return null;

            const areaCompliant = areaStmts.filter(s => s.status === 'Y').length;
            const areaRate = areaStmts.length > 0 ? Math.round((areaCompliant / areaStmts.length) * 100) : 0;
            const isExpanded = expandedAreas.has(area);
            const AreaIcon = area === '관리체계' ? Shield : area === '보호대책' ? Lock : FileCheck;

            return (
              <div key={area} className="rounded-2xl border border-slate-700/50 bg-slate-800/30 overflow-hidden">
                <button onClick={() => toggleArea(area)}
                  className="w-full flex items-center justify-between p-5 hover:bg-slate-700/20 transition">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      areaRate >= 80 ? 'bg-green-500/20 text-green-400' :
                      areaRate >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      <AreaIcon className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-white">{area}</h3>
                      <p className="text-sm text-slate-500">{areaStmts.length}개 통제항목</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-32">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">준수율</span>
                        <span className={`font-bold ${areaRate >= 80 ? 'text-green-400' : areaRate >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>{areaRate}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-700">
                        <div className={`h-2 rounded-full transition-all ${areaRate >= 80 ? 'bg-green-500' : areaRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${areaRate}%` }} />
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-700/50">
                    {/* Table Header */}
                    <div className="grid grid-cols-12 gap-2 p-3 bg-slate-800/50 text-xs font-medium text-slate-500">
                      <div className="col-span-1">항목</div>
                      <div className="col-span-2">통제내용</div>
                      <div className="col-span-1">평가</div>
                      <div className="col-span-1">상태</div>
                      <div className="col-span-1">위험점수</div>
                      <div className="col-span-2">개선계획</div>
                      <div className="col-span-1">담당자</div>
                      <div className="col-span-1">증적자료</div>
                      <div className="col-span-1">작업</div>
                    </div>

                    {/* Items by sub-category */}
                    {Object.entries(items).map(([itemName, stmts]) => (
                      <div key={itemName} className="border-t border-slate-700/30">
                        <div className="p-3 bg-slate-800/20 text-sm font-semibold text-cyan-400">{itemName}</div>
                        {stmts.map((stmt) => (
                          <div key={stmt.id} className="grid grid-cols-12 gap-2 p-3 hover:bg-slate-700/10 transition items-start border-t border-slate-800/30">
                            <div className="col-span-1 text-xs text-slate-400 pt-1 font-mono">{stmt.detail}</div>
                            <div className="col-span-2 text-xs text-slate-400 pt-1 line-clamp-2">{stmt.description}</div>
                            <div className="col-span-1">
                              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                stmt.assessment === 'Compliant' ? 'bg-green-500/20 text-green-400' :
                                stmt.assessment === 'Non-Compliant' ? 'bg-red-500/20 text-red-400' :
                                'bg-slate-500/20 text-slate-400'
                              }`}>
                                {stmt.assessment === 'Compliant' ? <CheckCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                                {stmt.assessment === 'Compliant' ? '준수' : stmt.assessment === 'Non-Compliant' ? '비준수' : 'N/A'}
                              </span>
                            </div>
                            <div className="col-span-1">
                              <select value={stmt.status}
                                onChange={e => updateGapItem(stmt.id, { status: e.target.value })}
                                className={`w-full rounded-lg py-1 px-2 text-xs font-medium text-white ${
                                  stmt.status === 'Y' ? 'bg-green-600' :
                                  stmt.status === 'N' ? 'bg-red-600' : 'bg-yellow-600'
                                }`}>
                                {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="col-span-1">
                              <span className={`text-xs font-bold ${
                                stmt.riskScore >= 12 ? 'text-red-400' :
                                stmt.riskScore >= 7 ? 'text-orange-400' :
                                stmt.riskScore >= 4 ? 'text-yellow-400' : 'text-green-400'
                              }`}>
                                {stmt.riskScore}
                              </span>
                            </div>
                            <div className="col-span-2">
                              <button onClick={() => openEdit(stmt)}
                                className="w-full text-left text-xs text-slate-400 hover:text-white truncate p-1 rounded bg-slate-800/50">
                                {stmt.actionPlan || '입력...'}
                              </button>
                            </div>
                            <div className="col-span-1">
                              <span className="text-xs text-slate-500 truncate block">{stmt.assignedTo || '-'}</span>
                            </div>
                            <div className="col-span-1">
                              <button onClick={() => openEvidenceModal(stmt.id)}
                                className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300">
                                <FolderOpen className="h-3 w-3" />
                                {stmt.evidences?.length || 0}
                              </button>
                            </div>
                            <div className="col-span-1 flex items-center gap-1">
                              <button onClick={() => openEdit(stmt)}
                                className="p-1 rounded text-slate-500 hover:bg-slate-700 hover:text-white">
                                <Edit3 className="h-3 w-3" />
                              </button>
                              {saving === stmt.id && <Loader2 className="h-3 w-3 animate-spin text-cyan-400" />}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Gap Analysis 항목 편집</h3>
              <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제항목</label>
                <p className="text-sm text-white bg-slate-800 p-3 rounded-lg">{editingItem.detail} - {editingItem.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">준수여부</label>
                  <select value={editForm.status} onChange={e => setEditForm({...editForm, status: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                    {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt === 'Y' ? '준수 (Y)' : opt === 'N' ? '비준수 (N)' : '해당없음 (NA)'}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">평가</label>
                  <p className="text-sm text-white bg-slate-800 p-2 rounded-lg">
                    {editForm.status === 'Y' ? 'Compliant' : editForm.status === 'N' ? 'Non-Compliant' : 'N/A'}
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">비준수 사유 / 현황</label>
                <textarea value={editForm.content} onChange={e => setEditForm({...editForm, content: e.target.value})}
                  rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="비준수 사유 또는 현황을 입력하세요..." />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">개선 계획 (Action Plan)</label>
                <textarea value={editForm.actionPlan} onChange={e => setEditForm({...editForm, actionPlan: e.target.value})}
                  rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="개선 방안 및 조치 계획을 입력하세요..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">담당자</label>
                  <input type="text" value={editForm.assignedTo} onChange={e => setEditForm({...editForm, assignedTo: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                    placeholder="보안관리자" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">기한</label>
                  <input type="date" value={editForm.dueDate} onChange={e => setEditForm({...editForm, dueDate: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium text-slate-400 hover:text-white">취소</button>
              <button onClick={saveEdit}
                className="px-6 py-2 rounded-xl bg-cyan-600 text-sm font-medium text-white hover:bg-cyan-500">저장</button>
            </div>
          </div>
        </div>
      )}

      {/* Evidence Modal */}
      {showEvidenceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2"><FolderOpen className="h-5 w-5 text-cyan-400" />증적자료 관리</h3>
              <button onClick={() => setShowEvidenceModal(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="mb-4">
              <label className="block text-sm text-slate-400 mb-2">파일 업로드</label>
              <div className="flex items-center gap-2">
                <input type="file" onChange={handleFileUpload} disabled={uploading}
                  className="flex-1 text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-cyan-600 file:text-white file:text-sm file:font-medium file:hover:bg-cyan-500" />
                {uploading && <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />}
              </div>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {evidences.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">업로드된 증적자료가 없습니다</p>
              ) : (
                evidences.map(ev => (
                  <div key={ev.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{ev.fileName}</p>
                      <p className="text-xs text-slate-500">{ev.year}년 • {(ev.fileSize / 1024).toFixed(1)} KB</p>
                    </div>
                    <button onClick={() => deleteEvidence(ev.id)}
                      className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-red-900/30">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

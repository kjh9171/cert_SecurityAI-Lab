'use client';
import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import {
  Shield, Target, CheckCircle, AlertTriangle, Activity, FileCheck, User,
  Clock, RefreshCw, Save, Loader2, Search, Edit3, FileText, X, ChevronDown, ChevronUp,
  BarChart3, PieChart, TrendingUp, ClipboardCheck, Download, Upload, Trash2, Plus,
  FolderOpen, Calendar, Eye, Lock, ArrowUpRight,
} from 'lucide-react';

interface Statement {
  id: string;
  field: string;
  item: string;
  detail: string;
  description: string;
  operationStatus: string;
  certType: string;
  operationDetail: string | null;
  nonSelectReason: string | null;
  relatedDocs: string | null;
  evidenceRecord: string | null;
  evidences: Evidence[];
}

interface Evidence {
  id: string;
  fileName: string;
  fileKey: string;
  fileSize: number;
  mimeType: string;
  year: number;
  description: string | null;
  createdAt: string;
}

const FIELDS = ['1. 관리체계 수립 및 운영', '2. 보호대책 요구사항', '3. 개인정보 처리단계별 요구사항'];
const STATUS_OPTIONS = ['Y', 'N', 'N/A'];
const CERT_TYPES = ['ISMS', 'ISMS-P', 'ISMS&ISMS-P'];

export default function OperationStatementPage() {
  const { data: session } = useSession();
  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremium = userPlan === 'PREMIUM';
  const [statements, setStatements] = useState<Statement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<Statement | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [selectedYear, setSelectedYear] = useState(2026);
  const [showEvidenceModal, setShowEvidenceModal] = useState<string | null>(null);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminForm, setAdminForm] = useState({ field: '', item: '', detail: '', description: '' });

  useEffect(() => { 
    fetchStatements();
    if (session?.user) {
      setIsAdmin((session.user as any)?.role === 'ADMIN' || (session.user as any)?.role === 'SUPER_ADMIN');
    }
  }, [selectedYear]);

  const fetchStatements = async () => {
    try {
      const res = await fetch(`/api/operation-statements?year=${selectedYear}`);
      if (res.ok) {
        const data = await res.json();
        setStatements(data.statements || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const updateStatement = useCallback(async (id: string, data: any) => {
    setSaving(id);
    try {
      await fetch('/api/operation-statements', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...data }),
      });
      fetchStatements();
    } catch { }
    finally { setSaving(null); }
  }, []);

  const openEdit = (stmt: Statement) => {
    setEditingItem(stmt);
    setEditForm({
      operationStatus: stmt.operationStatus,
      certType: stmt.certType,
      operationDetail: stmt.operationDetail || '',
      nonSelectReason: stmt.nonSelectReason || '',
      relatedDocs: stmt.relatedDocs || '',
      evidenceRecord: stmt.evidenceRecord || '',
    });
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    await updateStatement(editingItem.id, editForm);
    setEditingItem(null);
  };

  const toggleField = (field: string) => {
    setExpandedFields(prev => {
      const next = new Set(prev);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  };

  const openEvidenceModal = async (statementId: string) => {
    setShowEvidenceModal(statementId);
    try {
      const res = await fetch(`/api/operation-evidence?statementId=${statementId}`);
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
      formData.append('statementId', showEvidenceModal);
      formData.append('year', selectedYear.toString());
      const res = await fetch('/api/operation-evidence', { method: 'POST', body: formData });
      if (res.ok) {
        openEvidenceModal(showEvidenceModal);
      }
    } catch (err) { console.error(err); }
    finally { setUploading(false); }
  };

  const deleteEvidence = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/operation-evidence?id=${id}`, { method: 'DELETE' });
      if (res.ok) openEvidenceModal(showEvidenceModal!);
    } catch (err) { console.error(err); }
  };

  const handleAdminCreate = async () => {
    if (!adminForm.field || !adminForm.item || !adminForm.detail || !adminForm.description) return;
    try {
      const res = await fetch('/api/admin/operation-statements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...adminForm, year: selectedYear }),
      });
      if (res.ok) {
        setShowAdminModal(false);
        setAdminForm({ field: '', item: '', detail: '', description: '' });
        fetchStatements();
      }
    } catch (err) { console.error(err); }
  };

  const handleAdminDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/operation-statements?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchStatements();
    } catch (err) { console.error(err); }
  };

  const groupedByField = statements.reduce((acc, stmt) => {
    if (!acc[stmt.field]) acc[stmt.field] = {};
    if (!acc[stmt.field][stmt.item]) acc[stmt.field][stmt.item] = [];
    acc[stmt.field][stmt.item].push(stmt);
    return acc;
  }, {} as Record<string, Record<string, Statement[]>>);

  const totalItems = statements.length;
  const implementedCount = statements.filter(s => s.operationStatus === 'Y').length;
  const implRate = totalItems > 0 ? Math.round((implementedCount / totalItems) * 100) : 0;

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
          <p className="mb-6 text-slate-400">갭 분석 및 운영명세서 관리는 PREMIUM 플랜에서만 사용 가능합니다.</p>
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
              <ClipboardCheck className="h-8 w-8 text-cyan-400" />
              운영명세서
            </h1>
            <p className="mt-2 text-slate-400">ISMS-P 통제항목 현황 및 이행 관리</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white">
              {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}년</option>)}
            </select>
            {isAdmin && (
              <button onClick={() => setShowAdminModal(true)}
                className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-500">
                <Plus className="h-4 w-4" /> 템플릿 추가
              </button>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/5 border border-cyan-500/30 p-5">
            <div className="text-sm text-cyan-400 mb-2">전체 이행율</div>
            <p className="text-4xl font-bold text-white">{implRate}%</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-green-500/20 to-green-600/5 border border-green-500/30 p-5">
            <div className="text-sm text-green-400 mb-2">운영 중 (Y)</div>
            <p className="text-4xl font-bold text-green-400">{implementedCount}<span className="text-lg text-slate-500">/{totalItems}</span></p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-red-500/20 to-red-600/5 border border-red-500/30 p-5">
            <div className="text-sm text-red-400 mb-2">미운영 (N)</div>
            <p className="text-4xl font-bold text-red-400">{statements.filter(s => s.operationStatus === 'N').length}</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-yellow-500/20 to-yellow-600/5 border border-yellow-500/30 p-5">
            <div className="text-sm text-yellow-400 mb-2">해당없음 (N/A)</div>
            <p className="text-4xl font-bold text-yellow-400">{statements.filter(s => s.operationStatus === 'N/A').length}</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            placeholder="통제항목 검색..."
            className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>

        {/* Fields */}
        <div className="space-y-4">
          {FIELDS.map(field => {
            const items = groupedByField[field] || {};
            const fieldStmts = Object.values(items).flat();
            if (searchTerm && !fieldStmts.some(s => 
              s.detail.toLowerCase().includes(searchTerm.toLowerCase()) || 
              s.description.toLowerCase().includes(searchTerm.toLowerCase())
            )) return null;

            const fieldImpl = fieldStmts.filter(s => s.operationStatus === 'Y').length;
            const fieldRate = fieldStmts.length > 0 ? Math.round((fieldImpl / fieldStmts.length) * 100) : 0;
            const isExpanded = expandedFields.has(field);

            return (
              <div key={field} className="rounded-2xl border border-slate-700/50 bg-slate-800/30 overflow-hidden">
                <button onClick={() => toggleField(field)}
                  className="w-full flex items-center justify-between p-5 hover:bg-slate-700/20 transition">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      fieldRate >= 80 ? 'bg-green-500/20 text-green-400' :
                      fieldRate >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      <Shield className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-white">{field}</h3>
                      <p className="text-sm text-slate-500">{fieldStmts.length}개 통제항목</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-32">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">이행률</span>
                        <span className={`font-bold ${fieldRate >= 80 ? 'text-green-400' : fieldRate >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>{fieldRate}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-700">
                        <div className={`h-2 rounded-full transition-all ${fieldRate >= 80 ? 'bg-green-500' : fieldRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${fieldRate}%` }} />
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-700/50">
                    {/* Table Header */}
                    <div className="grid grid-cols-12 gap-2 p-3 bg-slate-800/50 text-xs font-medium text-slate-500">
                      <div className="col-span-1">번호</div>
                      <div className="col-span-2">항목</div>
                      <div className="col-span-2">상세내용</div>
                      <div className="col-span-1">운영여부</div>
                      <div className="col-span-1">인증구분</div>
                      <div className="col-span-2">운영현황</div>
                      <div className="col-span-1">관련문서</div>
                      <div className="col-span-1">증적자료</div>
                      <div className="col-span-1">작업</div>
                    </div>

                    {/* Items by sub-category */}
                    {Object.entries(items).map(([itemName, stmts]) => (
                      <div key={itemName} className="border-t border-slate-700/30">
                        <div className="p-3 bg-slate-800/20 text-sm font-semibold text-cyan-400">{itemName}</div>
                        {stmts.map((stmt, idx) => (
                          <div key={stmt.id} className="grid grid-cols-12 gap-2 p-3 hover:bg-slate-700/10 transition items-start border-t border-slate-800/30">
                            <div className="col-span-1 text-xs text-slate-500 pt-1">{stmt.detail}</div>
                            <div className="col-span-2 text-xs text-slate-400 pt-1 line-clamp-2">{stmt.description}</div>
                            <div className="col-span-2 text-xs text-slate-500 pt-1 line-clamp-2">{stmt.detail}</div>
                            <div className="col-span-1">
                              <select value={stmt.operationStatus}
                                onChange={e => updateStatement(stmt.id, { operationStatus: e.target.value })}
                                className={`w-full rounded-lg py-1 px-2 text-xs font-medium text-white ${
                                  stmt.operationStatus === 'Y' ? 'bg-green-600' :
                                  stmt.operationStatus === 'N' ? 'bg-red-600' : 'bg-yellow-600'
                                }`}>
                                {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="col-span-1">
                              <select value={stmt.certType}
                                onChange={e => updateStatement(stmt.id, { certType: e.target.value })}
                                className="w-full rounded-lg py-1 px-2 text-xs font-medium text-white bg-slate-700">
                                {CERT_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="col-span-2">
                              <button onClick={() => openEdit(stmt)}
                                className="w-full text-left text-xs text-slate-400 hover:text-white truncate p-1 rounded bg-slate-800/50">
                                {stmt.operationDetail || '입력...'}
                              </button>
                            </div>
                            <div className="col-span-1">
                              <span className="text-xs text-slate-500 truncate block">{stmt.relatedDocs || '-'}</span>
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
                              {isAdmin && (
                                <button onClick={() => handleAdminDelete(stmt.id)}
                                  className="p-1 rounded text-slate-500 hover:bg-red-900/50 hover:text-red-400">
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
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
              <h3 className="text-lg font-bold text-white">운영현황 입력</h3>
              <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제항목</label>
                <p className="text-sm text-white bg-slate-800 p-3 rounded-lg">{editingItem.detail} - {editingItem.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">운영여부</label>
                  <select value={editForm.operationStatus} onChange={e => setEditForm({...editForm, operationStatus: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                    {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">인증구분</label>
                  <select value={editForm.certType} onChange={e => setEditForm({...editForm, certType: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                    {CERT_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">운영현황 (육하원칙으로 상세히)</label>
                <textarea value={editForm.operationDetail} onChange={e => setEditForm({...editForm, operationDetail: e.target.value})}
                  rows={4} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="인증기준 대한 구축 및 실제 운영내용을 요약하여 작성..." />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">미선택 사유 (N 선택 시 필수)</label>
                <textarea value={editForm.nonSelectReason} onChange={e => setEditForm({...editForm, nonSelectReason: e.target.value})}
                  rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="운영하지 않는 경우 위험관리 결과 및 분석에 따른 미선택 사유..." />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">관련문서</label>
                <input type="text" value={editForm.relatedDocs} onChange={e => setEditForm({...editForm, relatedDocs: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="정책, 규정, 지침, 매뉴얼 등 문서 제목" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">증적자료 기록</label>
                <input type="text" value={editForm.evidenceRecord} onChange={e => setEditForm({...editForm, evidenceRecord: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="운영기록 제목(파일명) 및 번호, 시스템 위치 등" />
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

      {/* Admin Template Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">통제항목 템플릿 추가</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">분야</label>
                <select value={adminForm.field} onChange={e => setAdminForm({...adminForm, field: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  <option value="">선택</option>
                  {FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">항목</label>
                <input type="text" value={adminForm.item} onChange={e => setAdminForm({...adminForm, item: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="1.1 관리체계 기반 마련" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">상세내용</label>
                <input type="text" value={adminForm.detail} onChange={e => setAdminForm({...adminForm, detail: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="1.1.1 경영진의 참여" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제항목 설명</label>
                <textarea value={adminForm.description} onChange={e => setAdminForm({...adminForm, description: e.target.value})}
                  rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="통제항목에 대한 설명..." />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAdminModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium text-slate-400 hover:text-white">취소</button>
              <button onClick={handleAdminCreate}
                className="px-6 py-2 rounded-xl bg-purple-600 text-sm font-medium text-white hover:bg-purple-500">추가</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

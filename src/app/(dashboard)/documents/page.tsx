'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  FileText,
  Shield,
  Database,
  ClipboardList,
  Lock,
  Download,
  Plus,
  ArrowRight,
  ChevronRight,
  X,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  Eye,
  Edit3,
  Save,
  Clock,
  User,
  FileCheck,
  BarChart3,
  Activity,
  Target,
  ArrowLeft,
  Trash2,
} from 'lucide-react';

interface Document {
  id: string;
  title: string;
  type: string;
  content: any;
  createdAt: string;
  updatedAt: string;
  reportId?: string;
}

interface Report {
  id: string;
  title: string;
  fileName: string;
  createdAt: string;
  vulnCount: number;
  riskLevel?: string;
}

interface ControlItem {
  id: string;
  name: string;
  standard: string;
  status: string;
  evidence: string;
  responsiblePerson: string;
  reviewCycle: string;
  lastReviewDate: string;
  findings: Array<{ title: string; severity: string; recommendation: string }>;
}

interface DomainData {
  domainId: string;
  domainName: string;
  totalControls: number;
  compliantCount: number;
  nonCompliantCount: number;
  implementationRate: number;
  status: string;
  controlStatuses: { improving: number; monitoring: number; implemented: number; documented: number; established: number };
  controls: ControlItem[];
}

const DOCUMENT_TYPES = [
  {
    type: 'ASSET_INV',
    title: '정보자산 명세서',
    description: '서버 진단 결과가 자산 명세서에 자동 등록됩니다.',
    icon: Database,
    requiredPlan: 'PREMIUM',
    features: ['자산 유형 분류', '담당자 배정', '중요도 평가'],
  },
  {
    type: 'GAP_ANALYSIS',
    title: '갭 분석 보고서',
    description: 'ISMS-P 통제항목 대비 현황을 분석합니다.',
    icon: ClipboardList,
    requiredPlan: 'PREMIUM',
    features: ['통제항목 현황', '준수/미준수 판정', '개선 권고사항'],
  },
  {
    type: 'OP_STATEMENT',
    title: '운영명세서',
    description: '48개 통제항목에 대한 운영 현황 및 이행 증적을 관리합니다.',
    icon: Shield,
    requiredPlan: 'PREMIUM',
    features: ['통제항목별 운영 현황', '이행율 측정', '증적 및 담당자 관리'],
  },
  {
    type: 'ISMS_APP',
    title: 'ISMS-P 신청서 양식',
    description: 'ISMS-P 인증 신청에 필요한 서식 양식을 제공합니다.',
    icon: FileText,
    requiredPlan: 'PREMIUM',
    features: ['신청서 양식', '검토 체크리스트', 'PDF 다운로드'],
  },
];

const STATUS_LABELS: Record<string, string> = {
  improving: '개선필요',
  monitoring: '모니터링',
  implemented: '이행완료',
  documented: '문서화',
  established: '수립',
};

const STATUS_COLORS: Record<string, string> = {
  improving: 'text-red-400 bg-red-900/30 border-red-800',
  monitoring: 'text-yellow-400 bg-yellow-900/30 border-yellow-800',
  implemented: 'text-green-400 bg-green-900/30 border-green-800',
  documented: 'text-cyan-400 bg-cyan-900/30 border-cyan-800',
  established: 'text-blue-400 bg-blue-900/30 border-blue-800',
};

const DOMAIN_STATUS_COLORS: Record<string, string> = {
  양호: 'text-green-400 bg-green-900/30',
  보통: 'text-yellow-400 bg-yellow-900/30',
  미흡: 'text-orange-400 bg-orange-900/30',
  취약: 'text-red-400 bg-red-900/30',
};

const CONTROL_STATUS_OPTIONS = ['수립', '문서화', '이행', '모니터링', '개선'];

export default function DocumentsPage() {
  const { data: session } = useSession();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState('');
  const [createTitle, setCreateTitle] = useState('');
  const [selectedReport, setSelectedReport] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [pdfLoading, setPdfLoading] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [detailDoc, setDetailDoc] = useState<Document | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremium = userPlan === 'PREMIUM';
  const isStandard = userPlan === 'STANDARD';

  useEffect(() => {
    fetchDocuments();
    fetchReports();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReports = async () => {
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    }
  };

  const handleCreate = async () => {
    if (!createTitle && !selectedReport) return;
    setCreating(true);
    try {
      const body: any = { documentType: createType };
      if (selectedReport) {
        body.reportId = selectedReport;
      } else {
        body.title = createTitle;
      }
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setCreateTitle('');
        setSelectedReport('');
        fetchDocuments();
      }
    } catch (err) {
      console.error('Failed to create document:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadPdf = async (docId: string) => {
    setPdfLoading(docId);
    try {
      const res = await fetch(`/api/documents/${docId}/pdf`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `document_${docId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('PDF download failed:', err);
    } finally {
      setPdfLoading(null);
    }
  };

  const openCreateModal = (type: string) => {
    setCreateType(type);
    const docType = DOCUMENT_TYPES.find(d => d.type === type);
    setCreateTitle(docType?.title || '');
    setShowCreateModal(true);
  };

  const openDetail = (doc: Document) => {
    setDetailDoc(doc);
  };

  const closeDetail = () => {
    setDetailDoc(null);
  };

  const handleUpdateControl = useCallback(async (
    domainId: string,
    controlId: string,
    field: string,
    value: string
  ) => {
    if (!detailDoc) return;
    setSaving(true);
    try {
      const updatedContent = { ...detailDoc.content };
      const domain = updatedContent.domains?.find((d: DomainData) => d.domainId === domainId);
      if (!domain) return;
      const control = domain.controls?.find((c: ControlItem) => c.id === controlId);
      if (!control) return;
      (control as any)[field] = value;

      const res = await fetch(`/api/documents/${detailDoc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: updatedContent }),
      });
      if (res.ok) {
        setDetailDoc({ ...detailDoc, content: updatedContent });
      }
    } catch (err) {
      console.error('Failed to update control:', err);
    } finally {
      setSaving(false);
    }
  }, [detailDoc]);

  const handleDelete = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        setDocuments(prev => prev.filter(d => d.id !== docId));
        setDeleteConfirm(null);
        if (detailDoc?.id === docId) setDetailDoc(null);
      }
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const docStatus = (doc: Document) => {
    const hasContent = doc.content && typeof doc.content === 'object' && Object.keys(doc.content).length > 0;
    return hasContent ? '완료' : '작성중';
  };

  const getDomainStatusColor = (rate: number) => {
    if (rate >= 80) return 'bg-green-500';
    if (rate >= 50) return 'bg-yellow-500';
    if (rate >= 30) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const filteredDocuments = documents.filter(doc =>
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (detailDoc && detailDoc.type === 'OP_STATEMENT' && detailDoc.content?.domains) {
    const content = detailDoc.content;
    const exec = content.executiveSummary || {};
    const domains: DomainData[] = content.domains || [];

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={closeDetail} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{detailDoc.title}</h1>
            <p className="mt-1 text-sm text-slate-400">
              {new Date(detailDoc.createdAt).toLocaleDateString('ko-KR')} 생성
              {' • '}버전 {content.metadata?.documentVersion || '1.0'}
              {content.metadata?.reviewer ? ` • 검토자: ${content.metadata.reviewer}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDownloadPdf(detailDoc.id)}
              disabled={pdfLoading === detailDoc.id}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {pdfLoading === detailDoc.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              PDF 다운로드
            </button>
            <button
              onClick={() => { setDeleteConfirm(detailDoc.id); }}
              className="rounded-lg p-2 text-slate-400 hover:bg-red-900/30 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Target className="h-4 w-4" /> 전체 이행율
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{exec.implementationRate || 0}%</p>
            <div className="mt-2 h-2 rounded-full bg-slate-800">
              <div
                className={`h-2 rounded-full transition-all ${getDomainStatusColor(exec.implementationRate || 0)}`}
                style={{ width: `${exec.implementationRate || 0}%` }}
              />
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <FileCheck className="h-4 w-4" /> 준수 통제항목
            </div>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {exec.compliantControls || 0}
              <span className="text-lg text-slate-500">/{exec.totalControls || 0}</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <AlertTriangle className="h-4 w-4" /> 미흡 항목
            </div>
            <p className="mt-2 text-3xl font-bold text-yellow-400">
              {(exec.totalControls || 0) - (exec.compliantControls || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Activity className="h-4 w-4" /> 전체 위험도
            </div>
            <p className={`mt-2 text-2xl font-bold ${
              exec.overallRiskLevel === 'CRITICAL' ? 'text-red-400'
              : exec.overallRiskLevel === 'HIGH' ? 'text-orange-400'
              : exec.overallRiskLevel === 'MEDIUM' ? 'text-yellow-400'
              : 'text-green-400'
            }`}>{exec.overallRiskLevel || 'N/A'}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <CheckCircle className="h-4 w-4" /> 종합 평가
            </div>
            <p className={`mt-2 text-2xl font-bold ${
              exec.overallStatus === '양호' ? 'text-green-400'
              : exec.overallStatus === '보통' ? 'text-yellow-400'
              : 'text-red-400'
            }`}>{exec.overallStatus || 'N/A'}</p>
          </div>
        </div>

        {content.metadata?.nextReviewAt && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/30 p-3">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Clock className="h-4 w-4" />
              차기 검토일: {new Date(content.metadata.nextReviewAt).toLocaleDateString('ko-KR')}
              {' | '}최종 검토일: {content.metadata.lastReviewedAt ? new Date(content.metadata.lastReviewedAt).toLocaleDateString('ko-KR') : 'N/A'}
            </div>
          </div>
        )}

        {saving && (
          <div className="flex items-center gap-2 text-sm text-cyan-400">
            <Loader2 className="h-4 w-4 animate-spin" /> 저장중...
          </div>
        )}

        <div className="space-y-4">
          {domains.map((domain) => (
            <div key={domain.domainId} className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
              <div className="border-b border-slate-800 bg-slate-800/30 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-cyan-400" />
                    <h3 className="font-semibold text-white">{domain.domainName}</h3>
                    <span className="text-xs text-slate-500">({domain.totalControls}개 항목)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-green-500" title="이행완료" />
                      <span className="text-xs text-slate-400">{domain.controlStatuses?.implemented || 0}</span>
                      <span className="h-2 w-2 rounded-full bg-yellow-500" title="모니터링" />
                      <span className="text-xs text-slate-400">{domain.controlStatuses?.monitoring || 0}</span>
                      <span className="h-2 w-2 rounded-full bg-red-500" title="개선필요" />
                      <span className="text-xs text-slate-400">{domain.controlStatuses?.improving || 0}</span>
                    </div>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      DOMAIN_STATUS_COLORS[domain.status] || 'text-slate-400 bg-slate-800'
                    }`}>{domain.status}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-slate-800">
                    <div
                      className={`h-2 rounded-full transition-all ${getDomainStatusColor(domain.implementationRate)}`}
                      style={{ width: `${domain.implementationRate}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-white min-w-[3rem] text-right">{domain.implementationRate}%</span>
                </div>
              </div>

              <div className="divide-y divide-slate-800">
                {domain.controls.map((control) => (
                  <div key={control.id} className="p-4 hover:bg-slate-800/20 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">{control.name}</span>
                          <span className="text-xs text-slate-500">({control.standard})</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {control.responsiblePerson || '미지정'}
                          </span>
                          <span className="flex items-center gap-1">
                            <RefreshCw className="h-3 w-3" />
                            {control.reviewCycle || '연 1회'}
                          </span>
                          {control.lastReviewDate && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {control.lastReviewDate}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <FileCheck className="h-3 w-3" />
                            {control.evidence || '증적 없음'}
                          </span>
                        </div>
                        {control.findings && control.findings.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {control.findings.map((f, fi) => (
                              <span key={fi} className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${
                                f.severity === 'CRITICAL' ? 'bg-red-900/30 text-red-400'
                                : f.severity === 'HIGH' ? 'bg-orange-900/30 text-orange-400'
                                : f.severity === 'MEDIUM' ? 'bg-yellow-900/30 text-yellow-400'
                                : 'bg-green-900/30 text-green-400'
                              }`}>{f.title}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={control.status}
                          onChange={(e) => handleUpdateControl(domain.domainId, control.id, 'status', e.target.value)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium outline-none cursor-pointer ${
                            STATUS_COLORS[STATUS_LABELS[control.status] ? 
                              Object.entries(STATUS_LABELS).find(([,v]) => v === control.status)?.[0] || 'implemented'
                              : 'implemented']
                            || 'text-slate-400 bg-slate-800 border-slate-700'
                          }`}
                        >
                          {CONTROL_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => {
                            const newEvidence = prompt('증적 자료명을 입력하세요', control.evidence || '');
                            if (newEvidence !== null) {
                              handleUpdateControl(domain.domainId, control.id, 'evidence', newEvidence);
                            }
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white"
                          title="증적 편집"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {deleteConfirm === detailDoc.id && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6">
              <h3 className="text-lg font-semibold text-white mb-2">문서 삭제</h3>
              <p className="text-sm text-slate-400 mb-6">정말 이 문서를 삭제하시겠습니까?</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 rounded-lg border border-slate-700 bg-slate-800 py-2 text-sm text-white hover:bg-slate-700">취소</button>
                <button onClick={() => handleDelete(detailDoc.id)} className="flex-1 rounded-lg bg-red-600 py-2 text-sm text-white hover:bg-red-500">삭제</button>
              </div>
            </div>
          </div>
        )}

        {pdfLoading === detailDoc.id && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-6 py-4">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
              <span className="text-sm text-white">PDF 생성중...</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">인증 문서</h1>
          <p className="mt-1 text-slate-400">ISMS-P 인증을 위한 문서를 작성하고 관리하세요</p>
        </div>
        {documents.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="문서 검색..."
              className="w-64 rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {isStandard && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-4">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 text-yellow-400" />
            <div>
              <p className="text-sm text-yellow-400 font-medium">PREMIUM 전용 기능</p>
              <p className="text-xs text-yellow-300/70">ISMS-P 문서 자동화 기능은 PREMIUM 플랜에서만 사용 가능합니다.</p>
            </div>
            <Link href="/billing" className="ml-auto text-sm text-yellow-400 hover:text-yellow-300">
              업그레이드 →
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {DOCUMENT_TYPES.map((docType) => {
          const isLocked = docType.requiredPlan === 'PREMIUM' && !isPremium;
          const Icon = docType.icon;
          return (
            <div
              key={docType.type}
              className={`relative rounded-xl border bg-slate-900/50 p-6 ${
                isLocked ? 'border-slate-800 opacity-60' : 'border-slate-800'
              }`}
            >
              {isLocked && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/50">
                  <div className="flex items-center gap-2 rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-400">
                    <Lock className="h-4 w-4" />
                    PREMIUM 전용
                  </div>
                </div>
              )}
              <div className="flex items-start gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                  isLocked ? 'bg-slate-800' : 'bg-cyan-900/30'
                }`}>
                  <Icon className={`h-6 w-6 ${isLocked ? 'text-slate-500' : 'text-cyan-400'}`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">{docType.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{docType.description}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {docType.features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm text-slate-500">
                    <ChevronRight className="h-4 w-4 text-cyan-500" />
                    {feature}
                  </li>
                ))}
              </ul>
              {!isLocked && (
                <button
                  onClick={() => openCreateModal(docType.type)}
                  className="mt-4 flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"
                >
                  <Plus className="h-4 w-4" />
                  문서 작성
                </button>
              )}
            </div>
          );
        })}
      </div>

      {filteredDocuments.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">내 문서</h2>
          <div className="space-y-3">
            {filteredDocuments.map((doc) => {
              const typeInfo = DOCUMENT_TYPES.find(t => t.type === doc.type);
              const Icon = typeInfo?.icon || FileText;
              const isOpStatement = doc.type === 'OP_STATEMENT';
              const implRate = doc.content?.executiveSummary?.implementationRate;
              return (
                <div key={doc.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4 hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30 shrink-0">
                      <Icon className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white truncate">{doc.title}</p>
                        {isOpStatement && implRate !== undefined && (
                          <div className="flex items-center gap-1.5">
                            <div className="h-1.5 w-16 rounded-full bg-slate-800">
                              <div
                                className={`h-1.5 rounded-full ${getDomainStatusColor(implRate)}`}
                                style={{ width: `${implRate}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-500">{implRate}%</span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(doc.createdAt).toLocaleDateString('ko-KR')}
                        {typeInfo ? ` • ${typeInfo.title}` : ` • ${doc.type}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      docStatus(doc) === '완료' ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'
                    }`}>
                      {docStatus(doc)}
                    </span>
                    {isOpStatement && (
                      <button
                        onClick={() => openDetail(doc)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-cyan-900/30 hover:text-cyan-400"
                        title="상세 보기"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDownloadPdf(doc.id)}
                      disabled={pdfLoading === doc.id}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                      {pdfLoading === doc.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isPremium && documents.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <FileText className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="mt-4 text-lg font-medium text-white">문서가 없습니다</h3>
          <p className="mt-2 text-slate-400">위에서 문서 유형을 선택하여 새로운 문서를 작성하세요.</p>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">새 문서 작성</h3>
              <button onClick={() => setShowCreateModal(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-300 mb-1">문서 유형</label>
              <input
                type="text"
                value={DOCUMENT_TYPES.find(d => d.type === createType)?.title || createType}
                disabled
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-400"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-300 mb-1">
                진단 보고서 선택 (선택)
              </label>
              <select
                value={selectedReport}
                onChange={(e) => setSelectedReport(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="">직접 입력 (보고서 없이 작성)</option>
                {reports.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.title || r.fileName} - {r.createdAt ? new Date(r.createdAt).toLocaleDateString('ko-KR') : ''} ({r.vulnCount}건)
                  </option>
                ))}
              </select>
            </div>

            {!selectedReport && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-1">문서 제목</label>
                <input
                  type="text"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  placeholder="문서 제목을 입력하세요"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            )}

            <button
              onClick={handleCreate}
              disabled={creating || (!createTitle && !selectedReport)}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-cyan-600 py-2.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              {creating ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> 생성중...</>
              ) : (
                <><FileText className="h-4 w-4" /> 문서 생성</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

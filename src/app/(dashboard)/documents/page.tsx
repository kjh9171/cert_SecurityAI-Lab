'use client';

import { useEffect, useState } from 'react';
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
} from 'lucide-react';

interface Document {
  id: string;
  title: string;
  type: string;
  content: any;
  createdAt: string;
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
    description: '기술적 보안 영역 운영 현황 문서를 작성합니다.',
    icon: Shield,
    requiredPlan: 'PREMIUM',
    features: ['보안 정책 문서', '취약점 조치 이력', '운영 절차서'],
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

  const docStatus = (doc: Document) => {
    const hasContent = doc.content && typeof doc.content === 'object' && Object.keys(doc.content).length > 0;
    return hasContent ? '완료' : '작성중';
  };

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">인증 문서</h1>
        <p className="mt-1 text-slate-400">ISMS-P 인증을 위한 문서를 작성하고 관리하세요</p>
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

      {documents.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">내 문서</h2>
          <div className="space-y-3">
            {documents.map((doc) => {
              const typeInfo = DOCUMENT_TYPES.find(t => t.type === doc.type);
              const Icon = typeInfo?.icon || FileText;
              return (
                <div key={doc.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30">
                      <Icon className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{doc.title}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(doc.createdAt).toLocaleDateString('ko-KR')}
                        {typeInfo ? ` • ${typeInfo.title}` : ` • ${doc.type}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      docStatus(doc) === '완료' ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'
                    }`}>
                      {docStatus(doc)}
                    </span>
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

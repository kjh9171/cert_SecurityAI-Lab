'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Shield,
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  RefreshCw,
  Filter,
  Search,
  AlertCircle,
  BarChart2,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ComplianceDocument {
  id: string;
  title: string;
  type: string;
  content: any;
  createdAt: string;
  reportId: string;
  fileName: string;
}

interface ComplianceStats {
  totalControls: number;
  compliant: number;
  nonCompliant: number;
  partialCompliant: number;
  complianceRate: number;
  riskLevel: string;
}

const ISMS_P_DOMAINS = [
  { id: 'SECURITY_POLICY', name: '보안정책', icon: '📋' },
  { id: 'ASSET_MANAGEMENT', name: '자산관리', icon: '💻' },
  { id: 'HUMAN_RESOURCE', name: '인적보안', icon: '👥' },
  { id: 'PHYSICAL_SECURITY', name: '물리적 보안', icon: '🏢' },
  { id: 'ACCESS_CONTROL', name: '접근통제', icon: '🔐' },
  { id: 'OPERATIONS_SECURITY', name: '운영보안', icon: '⚙️' },
  { id: 'COMMUNICATIONS_SECURITY', name: '통신보안', icon: '📡' },
  { id: 'CRYPTOGRAPHY', name: '암호화', icon: '🔑' },
  { id: 'SUPPLIER_RELATIONSHIPS', name: '공급자 관계', icon: '🤝' },
  { id: 'INCIDENT_MANAGEMENT', name: '보안사고 관리', icon: '🚨' },
  { id: 'BUSINESS_CONTINUITY', name: '비즈니스 연속성', icon: '📊' },
  { id: 'COMPLIANCE', name: '준수', icon: '✅' },
];

const REPORT_TYPES = [
  { value: 'all', label: '전체 문서' },
  { value: 'GAP_ANALYSIS', label: '갭 분석 보고서' },
  { value: 'AUDIT_REPORT', label: '감사 보고서' },
  { value: 'COMPLIANCE_CERTIFICATE', label: '인증서' },
];

export default function CompliancePage() {
  const { data: session } = useSession();
  const [documents, setDocuments] = useState<ComplianceDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [expandedDomains, setExpandedDomains] = useState<string[]>([]);
  const [stats, setStats] = useState<ComplianceStats | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        const docs = data.documents || data;
        setDocuments(docs);
        calculateStats(docs);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (docs: ComplianceDocument[]) => {
    let totalControls = 0;
    let compliant = 0;
    let nonCompliant = 0;
    let partialCompliant = 0;

    docs.forEach(doc => {
      if (doc.content?.executiveSummary) {
        const ga = doc.content.gapAnalysis || [];
        ga.forEach((section: any) => {
          totalControls += section.totalControls || 0;
          compliant += section.compliant || 0;
          nonCompliant += section.nonCompliant || 0;
          partialCompliant += section.partialCompliant || 0;
        });
      }
    });

    const complianceRate = totalControls > 0
      ? Math.round(((compliant + partialCompliant * 0.5) / totalControls) * 100)
      : 100;

    setStats({
      totalControls,
      compliant,
      nonCompliant,
      partialCompliant,
      complianceRate,
      riskLevel: complianceRate >= 90 ? 'LOW' : complianceRate >= 70 ? 'MEDIUM' : complianceRate >= 50 ? 'HIGH' : 'CRITICAL',
    });
  };

  const handleGenerateDocument = async (reportId: string) => {
    setGenerating(reportId);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, documentType: 'GAP_ANALYSIS' }),
      });

      if (res.ok) {
        const data = await res.json();
        setDocuments(prev => [
          ...prev.filter(d => d.reportId !== reportId),
          {
            id: data.document.id,
            title: data.document.title,
            type: data.document.type,
            content: data.document.content,
            createdAt: data.document.createdAt,
            reportId: data.document.reportId,
            fileName: '',
          },
        ]);
        calculateStats([...documents, data.document]);
      }
    } catch (err) {
      console.error('Failed to generate document:', err);
    } finally {
      setGenerating(null);
    }
  };

  const handleDownloadPDF = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}/pdf`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `compliance_report_${docId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('PDF 다운로드 실패:', err);
    }
  };

  const toggleDomain = (domainId: string) => {
    setExpandedDomains(prev =>
      prev.includes(domainId)
        ? prev.filter(id => id !== domainId)
        : [...prev, domainId]
    );
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || doc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-6 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">ISMS-P 문서화</h1>
          <p className="mt-1 text-slate-400">취약점 분석 결과를 ISMS-P/ISO 27001 통제항목에 매핑합니다</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            stats?.riskLevel === 'LOW' ? 'bg-green-900/30 text-green-400' :
            stats?.riskLevel === 'MEDIUM' ? 'bg-yellow-900/30 text-yellow-400' :
            stats?.riskLevel === 'HIGH' ? 'bg-orange-900/30 text-orange-400' :
            'bg-red-900/30 text-red-400'
          }`}>
            <Shield className="h-3 w-3" />
            준수율: {stats?.complianceRate}%
          </span>
        </div>
      </div>

      {/* Compliance Stats */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="text-sm text-slate-400 mb-1">통제항목 총수</div>
            <div className="text-2xl font-bold text-white">{stats.totalControls}</div>
          </div>
          <div className="rounded-xl border border-green-900/30 bg-green-900/10 p-4">
            <div className="text-sm text-green-400 mb-1">준수</div>
            <div className="text-2xl font-bold text-green-400">{stats.compliant}</div>
          </div>
          <div className="rounded-xl border border-red-900/30 bg-red-900/10 p-4">
            <div className="text-sm text-red-400 mb-1">미준수</div>
            <div className="text-2xl font-bold text-red-400">{stats.nonCompliant}</div>
          </div>
          <div className="rounded-xl border border-yellow-900/30 bg-yellow-900/10 p-4">
            <div className="text-sm text-yellow-400 mb-1">부분 준수</div>
            <div className="text-2xl font-bold text-yellow-400">{stats.partialCompliant}</div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="문서 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          {REPORT_TYPES.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      {/* ISMS-P 도메인 준수 현황 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">영역</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">통제항목</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">준수</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">미준수</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">부분준수</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">준수율</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">상세</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {ISMS_P_DOMAINS.map(domain => {
              const domainDocs = documents.filter(d =>
                d.content?.gapAnalysis?.some((g: any) => g.domainId === domain.id)
              );
              const gaSection = domainDocs[0]?.content?.gapAnalysis?.find(
                (g: any) => g.domainId === domain.id
              );
              const total = gaSection?.totalControls || 0;
              const compliant = gaSection?.compliant || 0;
              const nonCompliant = gaSection?.nonCompliant || 0;
              const partial = gaSection?.partialCompliant || 0;
              const rate = total > 0 ? Math.round(((compliant + partial * 0.5) / total) * 100) : 100;
              const isExpanded = expandedDomains.includes(domain.id);

              return (
                <tr key={domain.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span>{domain.icon}</span>
                      <span className="font-medium text-white">{domain.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-sm text-slate-300">{total}</td>
                  <td className="px-4 py-3 text-center text-sm text-green-400">{compliant}</td>
                  <td className="px-4 py-3 text-center text-sm text-red-400">{nonCompliant}</td>
                  <td className="px-4 py-3 text-center text-sm text-yellow-400">{partial}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      rate >= 80 ? 'bg-green-900/30 text-green-400' :
                      rate >= 60 ? 'bg-yellow-900/30 text-yellow-400' :
                      'bg-red-900/30 text-red-400'
                    }`}>
                      {rate}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggleDomain(domain.id)}
                      className="rounded-lg p-1 hover:bg-slate-800 text-slate-400"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 문서 목록 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h2 className="text-lg font-semibold text-white">생성된 문서</h2>
          <span className="text-sm text-slate-400">{filteredDocuments.length}개</span>
        </div>
        {filteredDocuments.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <FileText className="h-12 w-12 mx-auto mb-4 text-slate-600" />
            <p>아직 생성된 감사 문서가 없습니다</p>
            <p className="text-sm mt-1">진단 보고서를 선택하여 문서를 생성하세요</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredDocuments.map(doc => (
              <div key={doc.id} className="p-4 hover:bg-slate-800/30 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-cyan-400" />
                    <div>
                      <p className="font-medium text-white">{doc.title}</p>
                      <p className="text-sm text-slate-500">
                        {new Date(doc.createdAt).toLocaleDateString('ko-KR')} • 유형: {doc.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownloadPDF(doc.id)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white"
                      title="PDF 다운로드"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 진단 보고서 선택하여 문서 생성 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">문서 자동 생성</h2>
        <p className="text-sm text-slate-400 mb-4">
          진단 보고서를 선택하면 ISMS-P/ISO 27001 통제항목에 매핑된 갭 분석 보고서를 자동으로 생성합니다.
          (PREMIUM 플랜 필요)
        </p>
        <ReportSelector onGenerate={handleGenerateDocument} generating={generating} />
      </div>

      {/* Compliance Guide */}
      <ComplianceGuide />
    </div>
  );
}

// 진단 보고서 선택기
function ReportSelector({ onGenerate, generating }: {
  onGenerate: (reportId: string) => void;
  generating: string | null;
}) {
  const [reports, setReports] = useState<Array<{
    id: string;
    title: string;
    fileName: string;
    createdAt: string;
    vulnCount: number;
    riskLevel?: string;
  }>>([]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await fetch('/api/reports');
        if (res.ok) {
          const data = await res.json();
          setReports(data.reports || data || []);
        }
      } catch (err) {
        console.error('Failed to fetch reports:', err);
      }
    };
    fetchReports();
  }, []);

  return (
    <div className="space-y-3">
      {reports.length === 0 ? (
        <p className="text-sm text-slate-400 text-center py-4">진단 보고서가 없습니다</p>
      ) : (
        reports.map(report => (
          <div
            key={report.id}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/30 p-4"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-400" />
              <div>
                <p className="font-medium text-white">{report.title || report.fileName}</p>
                <p className="text-xs text-slate-500">
                  {new Date(report.createdAt).toLocaleDateString('ko-KR')} • 취약점 {report.vulnCount}건
                </p>
              </div>
            </div>
            <button
              onClick={() => onGenerate(report.id)}
              disabled={generating === report.id}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              {generating === report.id ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  생성중...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  문서 생성
                </>
              )}
            </button>
          </div>
        ))
      )}
    </div>
  );
}

// ISMS-P 준수 가이드
function ComplianceGuide() {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-4">📖 ISMS-P 준수 가이드</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-4">
          <h3 className="font-medium text-cyan-400 mb-2">🎯 필수 통제항목 (선정 기준)</h3>
          <ul className="text-sm text-slate-300 space-y-1">
            <li>• 보안정책 (SP-01~SP-03): 조직의 보안 목표와 방향성 설정</li>
            <li>• 접근통제 (AC-01~AC-06): 정보 접근 권한 관리</li>
            <li>• 운영보안 (OS-01~OS-08): 시스템 운영 안전성 확보</li>
            <li>• 물리적 보안 (PS-01~PS-04): 시설 및 장비 보호</li>
            <li>• 보안사고 관리 (IM-01~IM-04): 사고 대응 및 복구</li>
          </ul>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-800/30 p-4">
          <h3 className="font-medium text-cyan-400 mb-2">📋 준수 체크리스트</h3>
          <ul className="text-sm text-slate-300 space-y-1">
            <li>✅ 보안정책 수립 및 최고관리자 승인</li>
            <li>✅ 정보자산 목록 관리 및 분류</li>
            <li>✅ 접근 권한의 최소 권한 원칙 적용</li>
            <li>✅ 정기적 보안 교육 및 인식 제고</li>
            <li>✅ 취약점 정기 점검 및 패치 관리</li>
            <li>✅ 백업 관리 및 복구 절차 수립</li>
            <li>✅ 로깅 및 모니터링 체계 구축</li>
            <li>✅ 보안사고 대응 절차 수립 및 훈련</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
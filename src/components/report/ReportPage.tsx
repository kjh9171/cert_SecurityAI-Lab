'use client';

import { useState, useEffect } from 'react';
import { Shield, List, BarChart2, Map as MapIcon, Download, Loader2 } from 'lucide-react';
import TabSummary from './TabSummary';
import TabDetail from './TabDetail';
import TabMatrix from './TabMatrix';
import TabISMS from './TabISMS';

interface ReportPageProps {
  assetId: string;
  reportId?: string;
}

export default function ReportPage({ assetId, reportId: _reportId }: ReportPageProps) {
  const [tab, setTab] = useState<'summary' | 'detail' | 'matrix' | 'isms'>('summary');
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReport();
  }, [assetId]);

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const url = assetId ? `/api/reports?id=${assetId}` : '/api/reports';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const reportData = data.report || data;
        setReport(reportData);
      } else {
        setError('보고서를 불러올 수 없습니다.');
      }
    } catch (err) {
      setError('보고서 조회 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!report?.id) return;
    try {
      const res = await fetch(`/api/reports/${report.id}/pdf`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CERTLAB_Report_${report.id}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('PDF download failed:', err);
    }
  };

  const getSummary = () => {
    if (report?.results?.executiveSummary) {
      return report.results.executiveSummary;
    }
    if (report?.executiveSummary) {
      return report.executiveSummary;
    }
    return {
      totalVulns: report?.vulnCount || 0,
      critical: report?.criticalCount || 0,
      high: report?.highCount || report?.results?.highCount || 0,
      medium: report?.mediumCount || report?.results?.mediumCount || 0,
      low: report?.lowCount || report?.results?.lowCount || 0,
      complianceScore: report?.score || report?.results?.complianceScore || 0,
      riskLevel: report?.riskLevel || report?.results?.riskLevel || 'MEDIUM',
    };
  };

  const getVulnerabilities = () => {
    if (report?.results?.vulnerabilities) return report.results.vulnerabilities;
    if (report?.findings) return Array.isArray(report.findings) ? report.findings : [];
    return [];
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">보고서를 불러오는 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <p className="text-sm text-slate-400">{error}</p>
      </div>
    );
  }

  const summary = report ? getSummary() : null;
  const vulnerabilities = getVulnerabilities();

  return (
    <div className="space-y-6">
      {/* 보고서 메타 헤더 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 mb-1">
              CERT Security Lab · 기술적 취약점 분석 보고서
            </p>
            <h2 className="text-lg font-semibold text-white mb-1">
              {report?.title || report?.hostname || '보안 진단'} 취약점 진단 결과
            </h2>
            <p className="text-xs text-slate-500">
              진단일: {report?.createdAt ? new Date(report.createdAt).toLocaleDateString('ko-KR') : '-'} · OS: {report?.osType || report?.os || '-'} · IP: {report?.ipAddress || '-'}
            </p>
          </div>

          <button
            onClick={handleDownloadPdf}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs transition-colors"
          >
            <Download className="h-3 w-3" /> PDF
          </button>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1.5 bg-slate-800/50 p-1.5 rounded-xl inline-flex">
        <TabButton
          active={tab === 'summary'}
          onClick={() => setTab('summary')}
          icon={<Shield className="h-3 w-3" />}
          label="총평"
        />
        <TabButton
          active={tab === 'detail'}
          onClick={() => setTab('detail')}
          icon={<List className="h-3 w-3" />}
          label="상세 분석"
        />
        <TabButton
          active={tab === 'matrix'}
          onClick={() => setTab('matrix')}
          icon={<BarChart2 className="h-3 w-3" />}
          label="매트릭스·차트"
        />
        <TabButton
          active={tab === 'isms'}
          onClick={() => setTab('isms')}
          icon={<MapIcon className="h-3 w-3" />}
          label="ISMS-P 매핑"
        />
      </div>

      {/* 탭 콘텐츠 */}
      {tab === 'summary' && summary && (
        <TabSummary
          score={summary.complianceScore || report?.score || 0}
          criticalCount={summary.critical || 0}
          highCount={summary.high || 0}
          mediumCount={summary.medium || 0}
          lowCount={summary.low || 0}
          aiSummary={report?.summary || report?.results?.aiSummary || '분석 결과가 없습니다.'}
          criticalItems={(vulnerabilities.filter((v: any) => v.severity === 'CRITICAL' || v.severity === '치명').slice(0, 5) as any[]) || []}
        />
      )}

      {tab === 'detail' && (
        <TabDetail vulnerabilities={vulnerabilities} />
      )}

      {tab === 'matrix' && (
        <TabMatrix
          categoryData={[]}
          severityData={[]}
        />
      )}

      {tab === 'isms' && (
        <TabISMS />
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
        active ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-white'
      }`}
      style={{
        backgroundColor: active ? '#0f172a' : 'transparent',
        color: active ? '#fff' : '#94a3b8'
      }}
    >
      {icon}{label}
    </button>
  );
}

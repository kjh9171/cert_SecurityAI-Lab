'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

// ── Types ────────────────────────────────────────────────────────────────────
interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  description: string | null;
  location: string | null;
  os: string | null;
  status: string;
  tags: string | null;
  managerName: string | null;
  responsiblePerson: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ScanResult {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  createdAt: string;
}

interface Report {
  id: string;
  title: string;
  type: string;
  status: string;
  assetId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// ── Constants ────────────────────────────────────────────────────────────────
const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹',
  CLOUD: '클라우드',
  ENDPOINT: '단말',
};

const TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  NETWORK: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  DATABASE: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  WEB: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' },
  CLOUD: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  ENDPOINT: { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/20' },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  active: { bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  inactive: { bg: 'bg-gray-500/10', text: 'text-gray-400' },
  completed: { bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  pending: { bg: 'bg-amber-500/10', text: 'text-amber-400' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-400' },
  draft: { bg: 'bg-slate-500/10', text: 'text-slate-400' },
  published: { bg: 'bg-blue-500/10', text: 'text-blue-400' },
};

function scoreColor(s: number | null | undefined): string {
  if (s == null) return '#9CA3AF';
  return s < 60 ? '#EF4444' : s < 80 ? '#F59E0B' : '#10B981';
}

// ── Components ──────────────────────────────────────────────────────────────
function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center p-12">
      <div className="inline-block w-10 h-10 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin"></div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="text-center py-12">
      <div className="text-red-400 mb-3">
        <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <p className="text-slate-300 mb-3">{message}</p>
      <Button variant="outline" onClick={onRetry}>다시 시도</Button>
    </Card>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <Card className="text-center py-12">
      <p className="text-slate-400">{message}</p>
    </Card>
  );
}

function AssetRow({ asset }: { asset: Asset }) {
  const tc = TYPE_COLORS[asset.type] || TYPE_COLORS.SERVER;
  const date = new Date(asset.createdAt).toLocaleDateString('ko-KR');

  return (
    <Link href={`/assets?id=${asset.id}`} className="block group">
      <Card className="hover:border-cyan-500/30 hover:bg-slate-800/50 transition-all cursor-pointer">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-xl border ${tc.bg} ${tc.text} ${tc.border}`}>
              <span className="text-lg">{TYPE_LABELS[asset.type] || '기타'}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">{asset.name}</h3>
                <Badge variant="low" className={tc.text}>
                  {asset.status === 'active' ? '활성' : asset.status === 'inactive' ? '비활성' : '폐기'}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {asset.os || 'OS 미등록'} • {asset.address}
                {asset.location && ` • ${asset.location}`}
              </p>
              {(asset.managerName || asset.responsiblePerson) && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {asset.managerName && <span className="inline-flex items-center gap-0.5 text-slate-500">관리자: {asset.managerName}</span>}
                  {asset.managerName && asset.responsiblePerson && <span className="mx-1 text-slate-600">·</span>}
                  {asset.responsiblePerson && <span className="inline-flex items-center gap-0.5 text-slate-500">책임자: {asset.responsiblePerson}</span>}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="text-slate-400">등록일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function ScanRow({ scan }: { scan: ScanResult }) {
  const date = new Date(scan.createdAt).toLocaleDateString('ko-KR');
  const score = scan.score;
  const scColor = scoreColor(score);
  const scoreBg = `${scColor}15`;

  return (
    <Link href={`/scan/results?scanId=${scan.id}`} className="block group">
      <Card className="hover:border-cyan-500/30 hover:bg-slate-800/50 transition-all cursor-pointer">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-slate-200 group-hover:text-cyan-400 transition-colors truncate">
                {scan.originalName || scan.fileName}
              </h3>
              <Badge variant={scan.status === 'completed' ? 'low' : scan.status === 'pending' ? 'medium' : 'high'}>
                {scan.status === 'completed' ? '완료' : scan.status === 'pending' ? '대기중' : '실패'}
              </Badge>
            </div>
            <p className="text-xs text-slate-400">
              {scan.status === 'completed' && score !== null && (
                <span>
                  점수: <span style={{ color: scColor }}>{score}</span>점
                  {score >= 80 && <span className="text-emerald-400 ml-1 font-bold">양호</span>}
                  {score >= 60 && score < 80 && <span className="text-amber-400 ml-1 font-bold">주의</span>}
                  {score < 60 && <span className="text-red-400 ml-1 font-bold">위험</span>}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <span className="text-slate-400">진단일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function ReportRow({ report }: { report: Report }) {
  const date = new Date(report.createdAt).toLocaleDateString('ko-KR');

  return (
    <Link href={`/reports?id=${report.id}`} className="block group">
      <Card className="hover:border-cyan-500/30 hover:bg-slate-800/50 transition-all cursor-pointer">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-slate-200 group-hover:text-cyan-400 transition-colors truncate">
                {report.title}
              </h3>
              <Badge variant={report.status === 'published' ? 'low' : 'neutral'}>
                {report.status === 'published' ? '게시됨' : '초안'}
              </Badge>
            </div>
            <p className="text-xs text-slate-400">
              유형: <span className="text-slate-300">{report.type}</span>
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <span className="text-slate-400">생성일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function MyPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'assets' | 'scans' | 'reports'>('assets');
  
  // Asset tab state
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  
  // Scan tab state
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState<string | null>(null);
  
  // Report tab state
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);

  // Load assets
  const loadAssets = async () => {
    setAssetsLoading(true);
    setAssetsError(null);
    try {
      const res = await fetch('/api/assets');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '자산 데이터를 불러올 수 없습니다.' }));
        console.error('[Asset Load Error]', error);
        setAssets([]);
        setAssetsError(error.message || '자산 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (error) {
      console.error('[Asset API Network Error]', error);
      setAssets([]);
      setAssetsError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setAssetsLoading(false);
    }
  };

  // Load scans
  const loadScans = async () => {
    setScansLoading(true);
    setScansError(null);
    try {
      const res = await fetch('/api/scan');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '진단 데이터를 불러올 수 없습니다.' }));
        console.error('[Scan Load Error]', error);
        setScans([]);
        setScansError(error.message || '진단 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setScans(data.scans || []);
      }
    } catch (error) {
      console.error('[Scan API Network Error]', error);
      setScans([]);
      setScansError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setScansLoading(false);
    }
  };

  // Load reports
  const loadReports = async () => {
    setReportsLoading(true);
    setReportsError(null);
    try {
      const res = await fetch('/api/reports');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '보고서 데이터를 불러올 수 없습니다.' }));
        console.error('[Report Load Error]', error);
        setReports([]);
        setReportsError(error.message || '보고서 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch (error) {
      console.error('[Report API Network Error]', error);
      setReports([]);
      setReportsError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'assets') loadAssets();
    else if (activeTab === 'scans') loadScans();
    else if (activeTab === 'reports') loadReports();
  }, [activeTab]);

  // Tab configuration
  const tabs = [
    { id: 'assets' as const, label: '자산관리', icon: '자산' },
    { id: 'scans' as const, label: '진단현황', icon: '진단' },
    { id: 'reports' as const, label: '보고서', icon: '보고' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">내 페이지</h1>
        <p className="text-sm text-slate-400 mt-1">자산, 진단, 보고서를 한 곳에서 관리하세요</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 p-1 bg-slate-900/50 rounded-xl border border-slate-800">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'assets' | 'scans' | 'reports')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-white/10">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {/* Assets Tab */}
        {activeTab === 'assets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-300">등록된 자산 ({assets.length})</h2>
            </div>
            {assetsLoading ? (
              <LoadingSpinner />
            ) : assetsError ? (
              <ErrorState message={assetsError} onRetry={loadAssets} />
            ) : assets.length > 0 ? (
              <div className="space-y-3">
                {assets.map((asset) => (
                  <AssetRow key={asset.id} asset={asset} />
                ))}
              </div>
            ) : (
              <EmptyState message="등록된 자산이 없습니다. 자산 관리 페이지에서 자산을 등록해주세요." />
            )}
          </div>
        )}

        {/* Scans Tab */}
        {activeTab === 'scans' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-300">진단 이력 ({scans.length})</h2>
            </div>
            {scansLoading ? (
              <LoadingSpinner />
            ) : scansError ? (
              <ErrorState message={scansError} onRetry={loadScans} />
            ) : scans.length > 0 ? (
              <div className="space-y-3">
                {scans.map((scan) => (
                  <ScanRow key={scan.id} scan={scan} />
                ))}
              </div>
            ) : (
              <EmptyState message="진단 결과가 없습니다. 진단 페이지에서 진단을 실행해주세요." />
            )}
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-300">보고서 ({reports.length})</h2>
            </div>
            {reportsLoading ? (
              <LoadingSpinner />
            ) : reportsError ? (
              <ErrorState message={reportsError} onRetry={loadReports} />
            ) : reports.length > 0 ? (
              <div className="space-y-3">
                {reports.map((report) => (
                  <ReportRow key={report.id} report={report} />
                ))}
              </div>
            ) : (
              <EmptyState message="보고서가 없습니다. 보고서 페이지에서 보고서를 생성해주세요." />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

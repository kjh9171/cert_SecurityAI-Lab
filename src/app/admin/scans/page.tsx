'use client';
import { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

// ============================================================
// Types
// ============================================================
interface AssetRecord {
  id: string; name: string; type: string; address: string; status: string;
  description?: string | null; location?: string | null; os?: string | null;
  managerName?: string | null; responsiblePerson?: string | null;
  createdAt: string; updatedAt: string;
  user: { name: string | null; email: string | null };
}

interface ScanRecord {
  id: string; fileName: string; originalName: string; status: string;
  score: number | null; critical: number; high: number; medium: number; low: number;
  createdAt: string;
  user: { name: string | null; email: string | null };
  asset: { name: string; type: string } | null;
}

interface ReportRecord {
  id: string; title: string; type: string; status: string; version: string;
  createdAt: string;
  user: { name: string | null; email: string | null };
  asset: { name: string; type: string } | null;
}

interface ActivityLogEntry {
  id: string;
  userId: string;
  type: string;
  action: string;
  target: string | null;
  ip: string | null;
  createdAt: string;
  user: { name: string | null; email: string | null } | null;
}

// ============================================================
// Constants
// ============================================================
const ASSET_TYPES = [
  { value: 'SERVER', label: '서버' },
  { value: 'NETWORK', label: '네트워크' },
  { value: 'DATABASE', label: '데이터베이스' },
  { value: 'WEB', label: '웹' },
  { value: 'CLOUD', label: '클라우드' },
  { value: 'ENDPOINT', label: '엔드포인트' },
];

const SCAN_STATUS_STYLES: Record<string, { label: string; color: string }> = {
  raw: { label: 'RAW', color: 'bg-slate-500' },
  analyzed: { label: '분석 완료', color: 'bg-green-500' },
  failed: { label: '실패', color: 'bg-red-500' },
};

// ============================================================
// Main Component
// ============================================================
export default function AdminScansPage() {
  const [activeTab, setActiveTab] = useState<'assets' | 'scans' | 'reports'>('assets');
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Asset state
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [assetForm, setAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });
  const [editingAsset, setEditingAsset] = useState<string | null>(null);
  const [editAssetForm, setEditAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '', status: 'active' });
  
  // Scan state
  const [scanFilters, setScanFilters] = useState({ status: '', startDate: '', endDate: '' });
  const [selectedScans, setSelectedScans] = useState<string[]>([]);
  const [scanStats, setScanStats] = useState<any>(null);
  const [editingScan, setEditingScan] = useState<string | null>(null);
  const [editScanScore, setEditScanScore] = useState<number>(0);
  const [editScanStatus, setEditScanStatus] = useState('');

  const [reportLogs, setReportLogs] = useState<ActivityLogEntry[]>([]);
  const [assetLogs, setAssetLogs] = useState<ActivityLogEntry[]>([]);
  const [scanLogs, setScanLogs] = useState<ActivityLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const groupedReports = useMemo(() => {
    const groupsMap = new Map<string, ReportRecord[]>();
    reports.forEach(report => {
      const key = report.title;
      if (!groupsMap.has(key)) groupsMap.set(key, []);
      groupsMap.get(key)!.push(report);
    });
    return Array.from(groupsMap.entries())
      .map(([title, items]) => ({ title, items }))
      .sort((a, b) => {
        const aLatest = Math.max(...a.items.map(r => new Date(r.createdAt).getTime()));
        const bLatest = Math.max(...b.items.map(r => new Date(r.createdAt).getTime()));
        return bLatest - aLatest;
      });
  }, [reports]);

  const toggleGroup = useCallback((title: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }, []);

  const fetchActivityLogs = async (domain: 'reports' | 'assets' | 'scans') => {
    setLogsLoading(true);
    try {
      const typeMap: Record<string, string> = {
        reports: 'REPORT_CREATE,REPORT_UPDATE,REPORT_DELETE',
        assets: 'ASSET_CREATE,ASSET_UPDATE,ASSET_DELETE',
        scans: 'SCAN_UPLOAD,SCAN_ANALYZE,SCAN_UPDATE,SCAN_DELETE',
      };
      const res = await fetch(`/api/admin/logs?type=${typeMap[domain]}&pageSize=20&sortDir=desc`);
      if (res.ok) {
        const data = await res.json();
        if (domain === 'reports') setReportLogs(data.logs || []);
        else if (domain === 'assets') setAssetLogs(data.logs || []);
        else setScanLogs(data.logs || []);
      }
    } catch (err) {
      console.error('[Activity Log Fetch Error]', err);
    }
    setLogsLoading(false);
  };

  const loadDataWithLogs = async () => {
    await loadData();
    if (activeTab === 'reports') await fetchActivityLogs('reports');
    else if (activeTab === 'assets') await fetchActivityLogs('assets');
    else if (activeTab === 'scans') await fetchActivityLogs('scans');
  };

  const refreshCurrentTab = () => {
    loadDataWithLogs();
  };

  useEffect(() => { loadDataWithLogs(); }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'assets') {
        const res = await fetch('/api/admin?tab=assets');
        if (res.ok) {
          const data = await res.json();
          setAssets(data.assets || []);
        }
      } else if (activeTab === 'scans') {
        const [scansRes, statsRes] = await Promise.all([
          fetch('/api/admin?tab=scans'),
          fetch('/api/admin?tab=scan-stats'),
          fetch('/api/admin?tab=cleanup-orphaned-reports'),
        ]);
        if (scansRes.ok) {
          const data = await scansRes.json();
          setScans(data.scans || []);
        }
        if (statsRes.ok) {
          const data = await statsRes.json();
          setScanStats(data.scanStats);
        }
      } else if (activeTab === 'reports') {
        const res = await fetch('/api/admin?tab=reports');
        if (res.ok) {
          const data = await res.json();
          setReports(data.reports || []);
        }
      }
    } catch (error) {
      console.error('[Data Load Error]', error);
    }
    setLoading(false);
  };

  const filteredAssets = assets.filter((a) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        a.name.toLowerCase().includes(query) ||
        a.address.toLowerCase().includes(query) ||
        a.type.toLowerCase().includes(query) ||
        a.user?.name?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const filteredScans = scans.filter((s) => {
    if (scanFilters.status && s.status !== scanFilters.status) return false;
    if (scanFilters.startDate && new Date(s.createdAt) < new Date(scanFilters.startDate)) return false;
    if (scanFilters.endDate && new Date(s.createdAt) > new Date(scanFilters.endDate)) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        s.fileName.toLowerCase().includes(query) ||
        s.user?.name?.toLowerCase().includes(query) ||
        s.asset?.name?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Asset handlers
  const handleCreateAsset = async () => {
    if (!assetForm.name || !assetForm.address) return;
    try {
      const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'createAsset', ...assetForm }) });
      if (res.ok) {
        setShowAssetForm(false);
        setAssetForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });
        refreshCurrentTab();
      }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleUpdateAsset = async () => {
    if (!editingAsset || !editAssetForm.name) return;
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'updateAsset', id: editingAsset, ...editAssetForm }) });
      if (res.ok) { setEditingAsset(null); refreshCurrentTab(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm('정말 이 자산을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?assetId=${assetId}`, { method: 'DELETE' });
      if (res.ok) refreshCurrentTab();
    } catch (error) { console.error("[SilentError]", error); }
  };

  // Scan handlers
  const handleUpdateScan = async (scanId: string) => {
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateScan', scanId, score: editScanScore, status: editScanStatus }) });
      if (res.ok) { setEditingScan(null); refreshCurrentTab(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteScan = async (scanId: string) => {
    if (!confirm('정말 이 진단 기록을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?scanId=${scanId}`, { method: 'DELETE' });
      if (res.ok) {
        refreshCurrentTab();
      } else {
        const data = await res.json().catch(() => ({}));
        console.error('[Scan Delete Error]', res.status, data.message || '');
        alert(data.message || '삭제 중 오류가 발생했습니다.');
      }
    } catch (err) {
      console.error('[Scan Delete Network Error]', err);
      alert('네트워크 오류로 삭제에 실패했습니다.');
    }
  };

  const handleBulkDeleteScans = async () => {
    if (selectedScans.length === 0) return;
    if (!confirm(`${selectedScans.length}개의 진단 내역을 삭제하시겠습니까?`)) return;
    try {
      const res = await fetch('/api/admin/bulk-delete-scans', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedScans }) });
      if (res.ok) { setSelectedScans([]); refreshCurrentTab(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-cyan-400">서버진단관리</h1>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="검색..."
            className="h-9 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none w-48"
          />
          <Button variant="outline" className="text-xs" onClick={refreshCurrentTab}>
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            새로고침
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-700 pb-2">
        <button
          onClick={() => { setActiveTab('assets'); setSearchQuery(''); }}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'assets'
              ? 'bg-cyan-500 text-white'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          자산 관리 ({assets.length})
        </button>
        <button
          onClick={() => { setActiveTab('scans'); setSearchQuery(''); }}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'scans'
              ? 'bg-cyan-500 text-white'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          진단 결과 ({scans.length})
        </button>
        <button
          onClick={() => { setActiveTab('reports'); setSearchQuery(''); }}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'reports'
              ? 'bg-cyan-500 text-white'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          보고서 ({reports.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'assets' ? (
        <>
          {/* Asset Form */}
          {showAssetForm && (
            <Card>
              <div className="space-y-3">
                <h4 className="text-xs font-medium text-white">새 자산 추가</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">자산명 *</label>
                    <input type="text" value={assetForm.name} onChange={(e) => setAssetForm({...assetForm, name: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">유형</label>
                    <select value={assetForm.type} onChange={(e) => setAssetForm({...assetForm, type: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                      {ASSET_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs text-slate-400 block mb-1">주소 *</label>
                    <input type="text" value={assetForm.address} onChange={(e) => setAssetForm({...assetForm, address: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="IP 또는 도메인" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" className="text-xs py-2" onClick={handleCreateAsset}>자산 추가</Button>
                  <Button variant="outline" className="text-xs py-2" onClick={() => setShowAssetForm(false)}>취소</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Asset List */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-300">전체 자산 ({filteredAssets.length}건)</h3>
              {!showAssetForm && <Button variant="outline" className="text-xs" onClick={() => setShowAssetForm(true)}>+ 자산 추가</Button>}
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2">이름</th>
                    <th className="px-3 py-2">유형</th>
                    <th className="px-3 py-2">주소</th>
                    <th className="px-3 py-2">상태</th>
                    <th className="px-3 py-2">사용자</th>
                    <th className="px-3 py-2">생성일</th>
                    <th className="px-3 py-2">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                      {editingAsset === asset.id ? (
                        <>
                          <td className="px-3 py-2">
                            <input type="text" value={editAssetForm.name} onChange={(e) => setEditAssetForm({...editAssetForm, name: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" />
                          </td>
                          <td className="px-3 py-2">
                            <select value={editAssetForm.type} onChange={(e) => setEditAssetForm({...editAssetForm, type: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                              {ASSET_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <input type="text" value={editAssetForm.address} onChange={(e) => setEditAssetForm({...editAssetForm, address: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-[10px] text-white font-mono" />
                          </td>
                          <td className="px-3 py-2">
                            <select value={editAssetForm.status} onChange={(e) => setEditAssetForm({...editAssetForm, status: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                              <option value="active">활성</option>
                              <option value="inactive">비활성</option>
                            </select>
                          </td>
                          <td className="px-3 py-2 text-slate-400">{asset.user?.name || asset.user?.email || '-'}</td>
                          <td className="px-3 py-2 text-slate-400">{new Date(asset.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={handleUpdateAsset}>저장</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingAsset(null)}>취소</Button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-2 font-medium text-white">{asset.name}</td>
                          <td className="px-3 py-2"><Badge variant="neutral">{asset.type}</Badge></td>
                          <td className="px-3 py-2 text-slate-400 font-mono text-[10px]">{asset.address}</td>
                          <td className="px-3 py-2"><Badge variant={asset.status === 'active' ? 'low' : 'medium'}>{asset.status === 'active' ? '활성' : '비활성'}</Badge></td>
                          <td className="px-3 py-2 text-slate-400">{asset.user?.name || asset.user?.email || '-'}</td>
                          <td className="px-3 py-2 text-slate-400">{new Date(asset.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                                onClick={() => { setEditingAsset(asset.id); setEditAssetForm({ name: asset.name, type: asset.type, address: asset.address, description: asset.description || '', location: asset.location || '', os: asset.os || '', tags: '', managerName: asset.managerName || '', responsiblePerson: asset.responsiblePerson || '', status: asset.status }); }}>수정</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteAsset(asset.id)}>삭제</Button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredAssets.length === 0 && <div className="text-center py-8 text-slate-500">등록된 자산이 없습니다.</div>}
            </div>
          </Card>

          {/* Activity Log - Asset Management */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-300">자산 변경 이력</h3>
              <span className="text-[10px] text-slate-500">{logsLoading ? '로딩 중...' : `최근 ${assetLogs.length}건`}</span>
            </div>
            {assetLogs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                    <tr>
                      <th className="px-3 py-2">일시</th>
                      <th className="px-3 py-2">사용자</th>
                      <th className="px-3 py-2">활동내역</th>
                      <th className="px-3 py-2">상세</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assetLogs.map((log) => (
                      <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-3 py-2 text-slate-300">{log.user?.name || log.user?.email || '-'}</td>
                        <td className="px-3 py-2 text-slate-400">{log.action}</td>
                        <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.target ? log.target.substring(0, 12) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-4">자산 변경 이력이 없습니다.</p>
            )}
          </Card>
        </>
      ) : activeTab === 'scans' ? (
        <>
          {/* Scans Tab - Scan Stats */}
          {scanStats && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                <p className="text-[10px] text-slate-400">평균 점수</p>
                <p className="text-lg font-bold text-cyan-400">{scanStats.avgScore}점</p>
              </div>
              <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                <p className="text-[10px] text-slate-400">치명적</p>
                <p className="text-lg font-bold text-red-400">{scanStats.totalCritical}</p>
              </div>
              <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                <p className="text-[10px] text-slate-400">높음</p>
                <p className="text-lg font-bold text-orange-400">{scanStats.totalHigh}</p>
              </div>
              <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                <p className="text-[10px] text-slate-400">중간</p>
                <p className="text-lg font-bold text-amber-400">{scanStats.totalMedium}</p>
              </div>
              <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                <p className="text-[10px] text-slate-400">낮음</p>
                <p className="text-lg font-bold text-emerald-400">{scanStats.totalLow}</p>
              </div>
            </div>
          )}

          {/* Scan Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
              value={scanFilters.status} onChange={(e) => setScanFilters({...scanFilters, status: e.target.value})}>
              <option value="">모든 상태</option>
              <option value="raw">RAW</option>
              <option value="analyzed">분석 완료</option>
              <option value="failed">실패</option>
            </select>
            <input type="date" className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
              value={scanFilters.startDate} onChange={(e) => setScanFilters({...scanFilters, startDate: e.target.value})} />
            <input type="date" className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
              value={scanFilters.endDate} onChange={(e) => setScanFilters({...scanFilters, endDate: e.target.value})} />
            <Button variant="outline" onClick={loadData}>필터 적용</Button>
          </div>

          {/* Bulk Actions */}
          {selectedScans.length > 0 && (
            <div className="flex items-center gap-2">
              <Button variant="danger" onClick={handleBulkDeleteScans} size="sm">{selectedScans.length}개 삭제</Button>
              <span className="text-xs text-slate-400">{selectedScans.length}개 항목 선택됨</span>
            </div>
          )}

          {/* Scan List */}
          <Card>
            <h3 className="text-sm font-bold mb-4 text-slate-300">진단 이력 ({filteredScans.length}건)</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2">
                      <input type="checkbox" checked={selectedScans.length === filteredScans.length && filteredScans.length > 0}
                        onChange={() => setSelectedScans(selectedScans.length === filteredScans.length && filteredScans.length > 0 ? [] : filteredScans.map(scan => scan.id))} />
                    </th>
                    <th className="px-3 py-2">파일</th>
                    <th className="px-3 py-2">사용자</th>
                    <th className="px-3 py-2">자산</th>
                    <th className="px-3 py-2">점수</th>
                    <th className="px-3 py-2">취약점</th>
                    <th className="px-3 py-2">상태</th>
                    <th className="px-3 py-2">날짜</th>
                    <th className="px-3 py-2">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredScans.map((scan) => (
                    <tr key={scan.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                      {editingScan === scan.id ? (
                        <>
                          <td className="px-3 py-2"><input type="checkbox" disabled /></td>
                          <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{scan.fileName}</td>
                          <td className="px-3 py-2 text-slate-300">{scan.user.name || scan.user.email}</td>
                          <td className="px-3 py-2 text-slate-400">{scan.asset?.name || '-'}</td>
                          <td className="px-3 py-2">
                            <input type="number" value={editScanScore} onChange={(e) => setEditScanScore(parseInt(e.target.value) || 0)} className="w-16 bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white text-center" min={0} max={100} />
                          </td>
                          <td className="px-3 py-2 text-xs">
                            <div className="flex gap-1">
                              {scan.critical > 0 && <span className="bg-red-600 text-white px-1 rounded">C:{scan.critical}</span>}
                              {scan.high > 0 && <span className="bg-orange-600 text-white px-1 rounded">H:{scan.high}</span>}
                              {scan.medium > 0 && <span className="bg-yellow-600 text-white px-1 rounded">M:{scan.medium}</span>}
                              {scan.low > 0 && <span className="bg-blue-600 text-white px-1 rounded">L:{scan.low}</span>}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <select value={editScanStatus} onChange={(e) => setEditScanStatus(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                              <option value="raw">RAW</option>
                              <option value="analyzed">analyzed</option>
                              <option value="failed">failed</option>
                            </select>
                          </td>
                          <td className="px-3 py-2 text-slate-400">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleUpdateScan(scan.id)}>저장</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingScan(null)}>취소</Button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-2">
                            <input type="checkbox" checked={selectedScans.includes(scan.id)}
                              onChange={() => setSelectedScans(selectedScans.includes(scan.id) ? selectedScans.filter(id => id !== scan.id) : [...selectedScans, scan.id])} />
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{scan.fileName}</td>
                          <td className="px-3 py-2 text-slate-300">{scan.user.name || scan.user.email}</td>
                          <td className="px-3 py-2 text-slate-400">{scan.asset?.name || '-'}</td>
                          <td className="px-3 py-2 font-bold text-white">{scan.score !== null ? `${scan.score}점` : '-'}</td>
                          <td className="px-3 py-2 text-xs">
                            <div className="flex gap-1">
                              {scan.critical > 0 && <span className="bg-red-600 text-white px-1 rounded">C:{scan.critical}</span>}
                              {scan.high > 0 && <span className="bg-orange-600 text-white px-1 rounded">H:{scan.high}</span>}
                              {scan.medium > 0 && <span className="bg-yellow-600 text-white px-1 rounded">M:{scan.medium}</span>}
                              {scan.low > 0 && <span className="bg-blue-600 text-white px-1 rounded">L:{scan.low}</span>}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <Badge variant={scan.status === 'analyzed' ? 'low' : scan.status === 'failed' ? 'critical' : 'medium'}>
                              {SCAN_STATUS_STYLES[scan.status]?.label || scan.status}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-slate-400">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                                onClick={() => { setEditingScan(scan.id); setEditScanScore(scan.score ?? 0); setEditScanStatus(scan.status); }}>수정</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteScan(scan.id)}>삭제</Button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredScans.length === 0 && <div className="text-center py-8 text-slate-500">진단 이력이 없습니다.</div>}
            </div>
          </Card>

          {/* Activity Log - Scan History */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-300">진단 변경 이력</h3>
              <span className="text-[10px] text-slate-500">{logsLoading ? '로딩 중...' : `최근 ${scanLogs.length}건`}</span>
            </div>
            {scanLogs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                    <tr>
                      <th className="px-3 py-2">일시</th>
                      <th className="px-3 py-2">사용자</th>
                      <th className="px-3 py-2">활동내역</th>
                      <th className="px-3 py-2">상세</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scanLogs.map((log) => (
                      <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-3 py-2 text-slate-300">{log.user?.name || log.user?.email || '-'}</td>
                        <td className="px-3 py-2 text-slate-400">{log.action}</td>
                        <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.target ? log.target.substring(0, 12) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-4">진단 변경 이력이 없습니다.</p>
            )}
          </Card>
        </>
      ) : (
        <>
          {/* Reports Tab - Grouped by title with action history */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-300">전체 보고서 ({reports.length}건)</h3>
              {reports.length > 0 && (
                <span className="text-[10px] text-slate-500">{groupedReports.length}개 보고서 유형</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2 w-6"></th>
                    <th className="px-3 py-2">보고서</th>
                    <th className="px-3 py-2">유형</th>
                    <th className="px-3 py-2">사용자</th>
                    <th className="px-3 py-2">자산</th>
                    <th className="px-3 py-2">상태</th>
                    <th className="px-3 py-2">생성/수정</th>
                    <th className="px-3 py-2">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedReports.map((group) => {
                    const isExpanded = expandedGroups.has(group.title);
                    const uniq = <T,>(arr: T[]): T[] => arr.filter((v, i, a) => a.indexOf(v) === i);
                    const types = uniq(group.items.map(r => r.type));
                    const users = uniq(group.items.map(r => r.user?.name || r.user?.email || '알 수 없음').filter(Boolean));
                    const assets = uniq(group.items.map(r => r.asset?.name).filter(Boolean));
                    const statuses = uniq(group.items.map(r => r.status));
                    const dates = group.items.map(r => new Date(r.createdAt));
                    const earliestDate = new Date(Math.min(...dates.map(d => d.getTime())));
                    const latestDate = new Date(Math.max(...dates.map(d => d.getTime())));
                    const allPublished = statuses.length === 1 && statuses[0] === 'published';

                    return (
                      <Fragment key={group.title}>
                        {/* Group header row */}
                        <tr className="border-b border-slate-700 hover:bg-slate-800/50 cursor-pointer"
                          onClick={() => toggleGroup(group.title)}>
                          <td className="px-3 py-3">
                            <svg className={`w-3.5 h-3.5 text-slate-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                              fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </td>
                          <td className="px-3 py-3">
                            <div>
                              <span className="font-medium text-white">{group.title}</span>
                              <span className="ml-2 text-[10px] text-slate-500">({group.items.length}회)</span>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              {types.map(t => <Badge key={t} variant="neutral" className="text-[9px]">{t}</Badge>)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-slate-400 text-[10px]">{users.join(', ') || '-'}</td>
                          <td className="px-3 py-3 text-slate-400 text-[10px]">{assets.join(', ') || '-'}</td>
                          <td className="px-3 py-3">
                            <Badge variant={allPublished ? 'low' : 'medium'} className="text-[9px]">
                              {allPublished ? '발행' : `${statuses.length}종`}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 text-slate-400 text-[10px] whitespace-nowrap">
                            {earliestDate.toLocaleDateString('ko-KR')}
                            {earliestDate.toISOString() !== latestDate.toISOString() && (
                              <span className="text-slate-600"> ~ {latestDate.toLocaleDateString('ko-KR')}</span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex gap-1">
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                                onClick={(e) => { e.stopPropagation(); toggleGroup(group.title); }}>
                                {isExpanded ? '접기' : '내역'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                        {/* Expanded sub-rows: individual report history */}
                        {isExpanded && group.items
                          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                          .map((report, idx) => (
                          <tr key={report.id} className="border-b border-slate-800/50 bg-slate-900/30">
                            <td className="px-3 py-2"></td>
                            <td className="px-3 py-2 pl-6" colSpan={7}>
                              <div className="flex items-center gap-3 py-1">
                                {/* Timeline dot */}
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0 ${
                                    report.status === 'published'
                                      ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                      : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                                  }`}>
                                    {idx + 1}
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                                    <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                      {new Date(report.createdAt).toLocaleString('ko-KR', {
                                        year: 'numeric', month: '2-digit', day: '2-digit',
                                        hour: '2-digit', minute: '2-digit'
                                      })}
                                    </span>
                                    <span className="text-slate-600">·</span>
                                    <span className="text-[10px] text-slate-400">
                                      생성: {report.user?.name || report.user?.email?.split('@')[0] || '-'}
                                    </span>
                                    {report.asset?.name && (
                                      <>
                                        <span className="text-slate-600">·</span>
                                        <span className="text-[10px] text-slate-500">자산: {report.asset.name}</span>
                                      </>
                                    )}
                                    <span className="text-slate-600">·</span>
                                    <Badge variant={report.status === 'published' ? 'low' : 'medium'} className="text-[9px]">
                                      {report.status === 'published' ? '발행' : '초안'}
                                    </Badge>
                                    <span className="text-[9px] font-mono text-slate-500">v{report.version}</span>
                                  </div>
                                </div>
                                {/* Delete action */}
                                <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700 shrink-0"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (!confirm(`"${report.title}" (${new Date(report.createdAt).toLocaleDateString('ko-KR')}) 삭제하시겠습니까?`)) return;
                                    try {
                                      const res = await fetch(`/api/admin?reportId=${report.id}`, { method: 'DELETE' });
                                      if (res.ok) refreshCurrentTab();
                                    } catch (error) { console.error("[SilentError]", error); }
                                  }}>
                                  삭제
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
              {reports.length === 0 && <div className="text-center py-8 text-slate-500">등록된 보고서가 없습니다.</div>}
            </div>
          </Card>

          {/* Activity Log - Report History */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-300">보고서 변경 이력</h3>
              <span className="text-[10px] text-slate-500">{logsLoading ? '로딩 중...' : `최근 ${reportLogs.length}건`}</span>
            </div>
            {reportLogs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                    <tr>
                      <th className="px-3 py-2">일시</th>
                      <th className="px-3 py-2">사용자</th>
                      <th className="px-3 py-2">활동내역</th>
                      <th className="px-3 py-2">상세</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportLogs.map((log) => (
                      <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-3 py-2 text-slate-300">{log.user?.name || log.user?.email || '-'}</td>
                        <td className="px-3 py-2 text-slate-400">{log.action}</td>
                        <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.target ? log.target.substring(0, 12) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-4">보고서 변경 이력이 없습니다.</p>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

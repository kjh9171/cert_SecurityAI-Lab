'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface ScanRecord {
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
  user: { name: string | null; email: string | null };
  asset: { name: string; type: string } | null;
}

export default function AdminScansPage() {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanFilters, setScanFilters] = useState({ status: '', startDate: '', endDate: '' });
  const [selectedScans, setSelectedScans] = useState<string[]>([]);
  const [scanStats, setScanStats] = useState<any>(null);
  const [editingScan, setEditingScan] = useState<string | null>(null);
  const [editScanScore, setEditScanScore] = useState<number>(0);
  const [editScanStatus, setEditScanStatus] = useState('');

  useEffect(() => { loadScans(); loadScanStats(); }, []);

  const loadScans = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=scans');
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
      }
    } catch {}
    setLoading(false);
  };

  const loadScanStats = async () => {
    try {
      const res = await fetch('/api/admin?tab=scan-stats');
      if (res.ok) { const data = await res.json(); setScanStats(data.scanStats); }
    } catch {}
  };

  const handleUpdateScan = async (scanId: string) => {
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateScan', scanId, score: editScanScore, status: editScanStatus }) });
      if (res.ok) { setEditingScan(null); loadScans(); }
    } catch {}
  };

  const handleDeleteScan = async (scanId: string) => {
    if (!confirm('정말 이 진단 기록을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?scanId=${scanId}`, { method: 'DELETE' });
      if (res.ok) loadScans();
    } catch {}
  };

  const handleBulkDeleteScans = async () => {
    if (selectedScans.length === 0) return;
    if (!confirm(`${selectedScans.length}개의 진단 내역을 삭제하시겠습니까?`)) return;
    try {
      const res = await fetch('/api/admin/bulk-delete-scans', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedScans }) });
      if (res.ok) { setSelectedScans([]); loadScans(); }
    } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">서버진단 관리</h1>
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">서버진단 이력 ({scans.length}건)</h3>
        {scanStats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <select className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
            value={scanFilters.status} onChange={(e) => setScanFilters({...scanFilters, status: e.target.value})}>
            <option value="">모든 상태</option><option value="raw">RAW</option><option value="analyzed">분석 완료</option><option value="failed">실패</option>
          </select>
          <input type="date" className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
            value={scanFilters.startDate} onChange={(e) => setScanFilters({...scanFilters, startDate: e.target.value})} />
          <input type="date" className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
            value={scanFilters.endDate} onChange={(e) => setScanFilters({...scanFilters, endDate: e.target.value})} />
          <Button variant="outline" onClick={loadScans}>필터 적용</Button>
        </div>
        {selectedScans.length > 0 && (
          <div className="flex items-center gap-2 mb-4">
            <Button variant="danger" onClick={handleBulkDeleteScans} size="sm">{selectedScans.length}개 삭제</Button>
            <span className="text-xs text-slate-400">{selectedScans.length}개 항목 선택됨</span>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2"><input type="checkbox" checked={selectedScans.length === scans.length && scans.length > 0}
                  onChange={() => setSelectedScans(selectedScans.length === scans.length && scans.length > 0 ? [] : scans.map(scan => scan.id))} /></th>
                <th className="px-3 py-2">파일</th><th className="px-3 py-2">사용자</th><th className="px-3 py-2">자산</th>
                <th className="px-3 py-2">점수</th><th className="px-3 py-2">취약점</th><th className="px-3 py-2">상태</th>
                <th className="px-3 py-2">날짜</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {scans.filter(scan => {
                if (scanFilters.status && scan.status !== scanFilters.status) return false;
                if (scanFilters.startDate && new Date(scan.createdAt) < new Date(scanFilters.startDate)) return false;
                if (scanFilters.endDate && new Date(scan.createdAt) > new Date(scanFilters.endDate)) return false;
                return true;
              }).map((scan) => (
                <tr key={scan.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  {editingScan === scan.id ? (
                    <>
                      <td className="px-3 py-2"><input type="checkbox" disabled /></td>
                      <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{scan.fileName}</td>
                      <td className="px-3 py-2 text-slate-300">{scan.user.name || scan.user.email}</td>
                      <td className="px-3 py-2 text-slate-400">{scan.asset?.name || '-'}</td>
                      <td className="px-3 py-2"><input type="number" value={editScanScore} onChange={(e) => setEditScanScore(parseInt(e.target.value) || 0)} className="w-16 bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white text-center" min={0} max={100} /></td>
                      <td className="px-3 py-2 text-xs"><div className="flex gap-1">
                        {scan.critical > 0 && <span className="bg-red-600 text-white px-1 rounded">C:{scan.critical}</span>}
                        {scan.high > 0 && <span className="bg-orange-600 text-white px-1 rounded">H:{scan.high}</span>}
                        {scan.medium > 0 && <span className="bg-yellow-600 text-white px-1 rounded">M:{scan.medium}</span>}
                        {scan.low > 0 && <span className="bg-blue-600 text-white px-1 rounded">L:{scan.low}</span>}
                      </div></td>
                      <td className="px-3 py-2"><select value={editScanStatus} onChange={(e) => setEditScanStatus(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                        <option value="raw">RAW</option><option value="analyzed">analyzed</option><option value="failed">failed</option>
                      </select></td>
                      <td className="px-3 py-2 text-slate-400">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                      <td className="px-3 py-2"><div className="flex gap-1">
                        <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleUpdateScan(scan.id)}>저장</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingScan(null)}>취소</Button>
                      </div></td>
                    </>
                  ) : (
                    <>
                      <td className="px-3 py-2"><input type="checkbox" checked={selectedScans.includes(scan.id)}
                        onChange={() => setSelectedScans(selectedScans.includes(scan.id) ? selectedScans.filter(id => id !== scan.id) : [...selectedScans, scan.id])} /></td>
                      <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{scan.fileName}</td>
                      <td className="px-3 py-2 text-slate-300">{scan.user.name || scan.user.email}</td>
                      <td className="px-3 py-2 text-slate-400">{scan.asset?.name || '-'}</td>
                      <td className="px-3 py-2 font-bold text-white">{scan.score !== null ? `${scan.score}점` : '-'}</td>
                      <td className="px-3 py-2 text-xs"><div className="flex gap-1">
                        {scan.critical > 0 && <span className="bg-red-600 text-white px-1 rounded">C:{scan.critical}</span>}
                        {scan.high > 0 && <span className="bg-orange-600 text-white px-1 rounded">H:{scan.high}</span>}
                        {scan.medium > 0 && <span className="bg-yellow-600 text-white px-1 rounded">M:{scan.medium}</span>}
                        {scan.low > 0 && <span className="bg-blue-600 text-white px-1 rounded">L:{scan.low}</span>}
                      </div></td>
                      <td className="px-3 py-2"><Badge level={scan.status === 'analyzed' ? 'low' : scan.status === 'failed' ? 'critical' : 'medium'}>
                        {scan.status === 'analyzed' ? '분석 완료' : scan.status === 'failed' ? '실패' : 'RAW'}
                      </Badge></td>
                      <td className="px-3 py-2 text-slate-400">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                      <td className="px-3 py-2"><div className="flex gap-1">
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                          onClick={() => { setEditingScan(scan.id); setEditScanScore(scan.score ?? 0); setEditScanStatus(scan.status); }}>수정</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteScan(scan.id)}>삭제</Button>
                      </div></td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {scans.length === 0 && <div className="text-center py-8 text-slate-500">진단 이력이 없습니다.</div>}
        </div>
      </Card>
    </div>
  );
}

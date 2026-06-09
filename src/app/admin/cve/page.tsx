'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Badge } from '@/app/(app)/ui/Badge';
import { Button } from '@/app/(app)/ui/Button';

interface CVEItem {
  cveId: string;
  cweId: string;
  severity: string;
  cvssScore: number | null;
  description: string;
  publishedAt: string;
  fetchedAt: string;
}

const SEVERITY_CONFIG: Record<string, { label: string; level: 'critical' | 'high' | 'medium' | 'low' | 'neutral' }> = {
  CRITICAL: { label: 'Critical', level: 'critical' },
  HIGH: { label: 'High', level: 'high' },
  MEDIUM: { label: 'Medium', level: 'medium' },
  LOW: { label: 'Low', level: 'low' },
};

export default function AdminCVEPage() {
  const [cves, setCves] = useState<CVEItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  useEffect(() => {
    loadCVEs();
  }, []);

  const loadCVEs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cve/search?limit=100');
      if (res.ok) {
        const data = await res.json();
        setCves(data.cves || []);
        setLastSync(data.lastSync || null);
      }
    } catch (error) { console.error("[SilentError]", error); }
    setLoading(false);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/cve/search', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSyncResult(`동기화 완료: ${data.synced || 0}건의 CVE가 업데이트되었습니다.`);
        loadCVEs();
      } else {
        setSyncResult('동기화에 실패했습니다.');
      }
    } catch {
      setSyncResult('동기화 중 오류가 발생했습니다.');
    }
    setSyncing(false);
  };

  const handleDeleteOld = async () => {
    if (!confirm('90일 이상 경과한 CVE 캐시를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch('/api/cve/search', { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setSyncResult(`${data.deleted || 0}건의 오래된 CVE가 삭제되었습니다.`);
        loadCVEs();
      }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const filtered = cves.filter((cve) => {
    if (search && !cve.cveId.toLowerCase().includes(search.toLowerCase()) &&
        !cve.description.toLowerCase().includes(search.toLowerCase()) &&
        !cve.cweId.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (severityFilter && cve.severity.toUpperCase() !== severityFilter) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">CVE/CWE 관리</h1>
        <div className="flex gap-2">
          <Button variant="primary" onClick={handleSync} isLoading={syncing}>
            NVD 동기화
          </Button>
          <Button variant="outline" onClick={handleDeleteOld}>
            오래된 캐시 삭제
          </Button>
        </div>
      </div>

      {lastSync && (
        <p className="text-xs text-slate-500">
          마지막 동기화: {new Date(lastSync).toLocaleString('ko-KR')}
        </p>
      )}

      {syncResult && (
        <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-4 py-2 text-sm text-cyan-400">
          {syncResult}
        </div>
      )}

      {/* 필터 */}
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="CVE ID, CWE ID, 설명으로 검색..."
          className="flex-1 max-w-sm h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none"
        />
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
        >
          <option value="">전체 심각도</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <p className="text-slate-400">로딩 중...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500">등록된 CVE 데이터가 없습니다.</p>
            <p className="text-xs text-slate-600 mt-1">NVD 동기화 버튼을 눌러 최신 CVE 데이터를 가져오세요.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                <tr>
                  <th className="px-3 py-2">CVE ID</th>
                  <th className="px-3 py-2">CWE ID</th>
                  <th className="px-3 py-2">심각도</th>
                  <th className="px-3 py-2">CVSS</th>
                  <th className="px-3 py-2">설명</th>
                  <th className="px-3 py-2">공개일</th>
                  <th className="px-3 py-2">캐시일</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 50).map((cve, idx) => {
                  const sevInfo = SEVERITY_CONFIG[cve.severity.toUpperCase()] || SEVERITY_CONFIG.MEDIUM;
                  return (
                    <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                      <td className="px-3 py-2 font-mono text-cyan-400">{cve.cveId}</td>
                      <td className="px-3 py-2 font-mono text-slate-400">{cve.cweId || '-'}</td>
                      <td className="px-3 py-2">
                        <Badge variant={sevInfo.level}>{sevInfo.label}</Badge>
                      </td>
                      <td className="px-3 py-2 text-slate-300">
                        {cve.cvssScore != null ? cve.cvssScore.toFixed(1) : '-'}
                      </td>
                      <td className="px-3 py-2 text-slate-400 max-w-[300px] truncate" title={cve.description}>
                        {cve.description || '-'}
                      </td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                        {cve.publishedAt ? new Date(cve.publishedAt).toLocaleDateString('ko-KR') : '-'}
                      </td>
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                        {cve.fetchedAt ? new Date(cve.fetchedAt).toLocaleDateString('ko-KR') : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

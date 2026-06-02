'use client';
import { useState, useEffect } from 'react';

interface IsmsRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  year: number;
  status: string;
  operationDetail: string | null;
  relatedDocs: string | null;
  evidenceRecords: string | null;
  controlCode: string;
  controlTitle: string;
  controlDomain: string;
  controlArea: string;
  createdAt: string;
  updatedAt: string;
}

interface IsmsStats {
  total: number;
  Y: number;
  P: number;
  N: number;
  NA: number;
}

const STATUS_COLORS: Record<string, string> = {
  Y: 'bg-emerald-500',
  P: 'bg-amber-500',
  N: 'bg-red-500',
  NA: 'bg-gray-500',
};

export default function AdminIsmsManuals() {
  const [records, setRecords] = useState<IsmsRecord[]>([]);
  const [stats, setStats] = useState<IsmsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('2026');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => { loadData(); }, [statusFilter, yearFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (yearFilter) params.set('year', yearFilter);
      const res = await fetch(`/api/admin/isms-manuals?${params}`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records || []);
        setStats(data.stats || null);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const toggleExpand = (id: string) => setExpandedId(expandedId === id ? null : id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">ISMS 운영명세서 관리</h1>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 text-center">
            <span className="text-[10px] font-bold text-slate-400 block">전체</span>
            <div className="text-xl font-extrabold text-white">{stats.total}</div>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 text-center">
            <span className="text-[10px] font-bold text-emerald-400 block">이행(Y)</span>
            <div className="text-xl font-extrabold text-emerald-400">{stats.Y}</div>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-center">
            <span className="text-[10px] font-bold text-amber-400 block">부분이행(P)</span>
            <div className="text-xl font-extrabold text-amber-400">{stats.P}</div>
          </div>
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
            <span className="text-[10px] font-bold text-red-400 block">미이행(N)</span>
            <div className="text-xl font-extrabold text-red-400">{stats.N}</div>
          </div>
          <div className="bg-slate-700/50 border border-slate-600 rounded-lg p-3 text-center">
            <span className="text-[10px] font-bold text-slate-400 block">해당없음(NA)</span>
            <div className="text-xl font-extrabold text-slate-300">{stats.NA}</div>
          </div>
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {[
          { value: '', label: '전체' },
          { value: 'Y', label: 'Y (이행)' },
          { value: 'P', label: 'P (미흡)' },
          { value: 'N', label: 'N (미이행)' },
          { value: 'NA', label: 'NA' },
        ].map(opt => (
          <button key={opt.value} onClick={() => setStatusFilter(opt.value)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${statusFilter === opt.value ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
            {opt.label}
          </button>
        ))}
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="ml-auto bg-slate-700 text-slate-300 border border-slate-600 rounded-lg px-3 py-1.5 text-xs font-bold outline-none">
          <option value="2026">2026년</option>
          <option value="2025">2025년</option>
        </select>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">로딩 중...</div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">등록된 운영 데이터가 없습니다.</div>
        ) : (
          <div className="divide-y divide-slate-700/50">
            {records.map(r => (
              <div key={r.id}>
                <div onClick={() => toggleExpand(r.id)} className="px-5 py-3 flex items-center gap-4 text-xs cursor-pointer hover:bg-slate-700/30 transition">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_COLORS[r.status] || 'bg-gray-500'}`} />
                  <span className="text-slate-400 w-20 shrink-0">{r.userEmail}</span>
                  <span className="font-mono font-bold text-slate-300 w-14 shrink-0">{r.controlCode}</span>
                  <span className="text-white flex-1 truncate font-medium">{r.controlTitle}</span>
                  <span className="text-slate-500 shrink-0">{r.controlDomain.substring(0, 8)}</span>
                  <span className={`font-bold shrink-0 ${r.status === 'Y' ? 'text-emerald-400' : r.status === 'P' ? 'text-amber-400' : r.status === 'N' ? 'text-red-400' : 'text-slate-400'}`}>{r.status}</span>
                  <span className="text-slate-500 shrink-0">{new Date(r.updatedAt).toLocaleDateString('ko-KR')}</span>
                </div>
                {expandedId === r.id && (
                  <div className="px-5 pb-4 pt-2 bg-slate-800/80 border-t border-slate-700/50 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div><span className="text-slate-500 font-bold block mb-0.5">사용자</span><span className="text-slate-300">{r.userName} ({r.userEmail})</span></div>
                      <div><span className="text-slate-500 font-bold block mb-0.5">영역</span><span className="text-slate-300">{r.controlArea}</span></div>
                    </div>
                    {r.operationDetail && (
                      <div><span className="text-slate-500 font-bold block mb-0.5">운영현황</span><div className="p-2 bg-slate-900/50 border border-slate-700 rounded text-slate-300 whitespace-pre-wrap">{r.operationDetail}</div></div>
                    )}
                    {r.relatedDocs && (
                      <div><span className="text-slate-500 font-bold block mb-0.5">관련문서</span><div className="p-2 bg-slate-900/50 border border-slate-700 rounded text-slate-300 whitespace-pre-wrap">{r.relatedDocs}</div></div>
                    )}
                    {r.evidenceRecords && (
                      <div><span className="text-slate-500 font-bold block mb-0.5">증적자료</span><div className="p-2 bg-slate-900/50 border border-slate-700 rounded text-slate-300 whitespace-pre-wrap">{r.evidenceRecords}</div></div>
                    )}
                    {!r.operationDetail && !r.relatedDocs && !r.evidenceRecords && (
                      <p className="text-slate-500 text-center py-2">작성된 운영현황이 없습니다.</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

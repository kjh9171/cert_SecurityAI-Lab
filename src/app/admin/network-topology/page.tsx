'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface TopologyRecord {
  id: string;
  name: string;
  description: string | null;
  prompt: string | null;
  diagramData: any;
  assetIds: string[];
  generatedByAI: boolean;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string | null; email: string | null };
}

interface ApiResponse {
  topologies: TopologyRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function AdminNetworkTopologyPage() {
  const [topologies, setTopologies] = useState<TopologyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedTopology, setSelectedTopology] = useState<TopologyRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const pageSize = 20;

  const loadTopologies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`/api/admin/network-topology?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ApiResponse = await res.json();
      setTopologies(data.topologies);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || '데이터를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { loadTopologies(); }, [loadTopologies]);

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/network-topology?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('삭제 실패');
      setDeleteConfirm(null);
      loadTopologies();
    } catch (err: any) {
      alert('삭제 중 오류가 발생했습니다.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadTopologies();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">네트워크 구성도 관리</h1>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="구성도명 검색..."
          className="flex-1 px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
        />
        <Button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-bold">
          검색
        </Button>
      </form>

      {/* Error state */}
      {error && (
        <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
          <p className="text-red-400 font-semibold mb-2">데이터 로딩 실패</p>
          <p className="text-sm text-slate-400 mb-4">{error}</p>
          <Button onClick={loadTopologies} className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-bold">
            다시 시도
          </Button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !error && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="h-4 w-32 bg-slate-700 rounded" />
                <div className="h-4 w-48 bg-slate-700 rounded" />
                <div className="h-4 w-24 bg-slate-700 rounded ml-auto" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && topologies.length === 0 && (
        <div className="text-center py-16 bg-slate-800/20 rounded-xl border border-slate-800">
          <svg className="w-16 h-16 mx-auto text-slate-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
          </svg>
          <p className="text-slate-400 text-sm">등록된 네트워크 구성도가 없습니다.</p>
        </div>
      )}

      {/* Topology list */}
      {!loading && !error && topologies.length > 0 && (
        <div className="space-y-3">
          {topologies.map((topo) => (
            <div
              key={topo.id}
              className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-5 flex items-center justify-between gap-4 hover:border-slate-600/50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-sm text-white truncate">{topo.name}</h3>
                  {topo.generatedByAI && (
                    <Badge variant="neutral" className="text-[10px] text-cyan-400">AI</Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {topo.description || '(설명 없음)'}
                </p>
                <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                  <span>작성자: {topo.user.name || topo.user.email?.split('@')[0] || '알 수 없음'}</span>
                  <span>생성일: {new Date(topo.createdAt).toLocaleDateString('ko-KR')}</span>
                  {topo.assetIds.length > 0 && (
                    <span>연결 자산: {topo.assetIds.length}개</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  onClick={() => setSelectedTopology(topo)}
                  className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-lg"
                >
                  상세
                </Button>
                <Button
                  onClick={() => setDeleteConfirm(topo.id)}
                  className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs rounded-lg border border-red-500/20"
                >
                  삭제
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-lg disabled:opacity-40"
          >
            이전
          </Button>
          <span className="text-xs text-slate-400 px-3">
            {page} / {totalPages}
          </span>
          <Button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-lg disabled:opacity-40"
          >
            다음
          </Button>
        </div>
      )}

      {/* Detail Modal */}
      {selectedTopology && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedTopology(null)}>
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{selectedTopology.name}</h2>
              <button onClick={() => setSelectedTopology(null)} className="text-slate-400 hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-1">작성자</p>
                <p className="text-sm text-white">{selectedTopology.user.name || selectedTopology.user.email || '알 수 없음'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">설명</p>
                <p className="text-sm text-slate-300">{selectedTopology.description || '(없음)'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">생성일</p>
                <p className="text-sm text-slate-300">{new Date(selectedTopology.createdAt).toLocaleString('ko-KR')}</p>
              </div>
              {selectedTopology.prompt && (
                <div>
                  <p className="text-xs text-slate-500 mb-1">AI 프롬프트</p>
                  <pre className="text-xs text-slate-400 bg-slate-950 rounded-lg p-3 max-h-32 overflow-y-auto whitespace-pre-wrap">{selectedTopology.prompt}</pre>
                </div>
              )}
              <div>
                <p className="text-xs text-slate-500 mb-1">연결 자산 ID 목록</p>
                <p className="text-sm text-slate-300">{selectedTopology.assetIds.length > 0 ? selectedTopology.assetIds.join(', ') : '(없음)'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">구성도 데이터 (diagramData)</p>
                <pre className="text-xs text-slate-400 bg-slate-950 rounded-lg p-3 max-h-60 overflow-y-auto whitespace-pre-wrap font-mono">
                  {JSON.stringify(selectedTopology.diagramData, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => !deleting && setDeleteConfirm(null)}>
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">구성도 삭제</h3>
            <p className="text-sm text-slate-400 mb-6">
              정말 이 네트워크 구성도를 삭제하시겠습니까?<br />
              이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg"
              >
                취소
              </Button>
              <Button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg"
              >
                {deleting ? '삭제 중...' : '삭제'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

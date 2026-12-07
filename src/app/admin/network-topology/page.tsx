'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface TopologyRecord {
  id: string;
  name: string;
  description: string | null;
  prompt: string | null;
  diagramData: unknown;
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
    } catch (err) {
      setError(err instanceof Error ? err.message : '데이터를 불러올 수 없습니다.');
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
    } catch {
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">Admin / Network Topology</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">네트워크 구성도 관리</h1>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="구성도명 검색..."
          className="flex-1 border border-white/[0.08] bg-transparent px-4 py-2 text-[12px] text-white placeholder:text-white/20 focus:border-white/50 focus:outline-none"
        />
        <Button type="submit" variant="primary" size="sm" className="h-9">
          검색
        </Button>
      </form>

      {/* Error state */}
      {error && (
        <div className="border border-[#e5484d]/30 bg-[#e5484d]/[0.04] p-8 text-center">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f87171]">데이터 로딩 실패</p>
          <p className="mb-4 break-keep text-[12px] text-white/40">{error}</p>
          <Button onClick={loadTopologies} variant="outline" size="sm">
            다시 시도
          </Button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !error && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="animate-pulse border border-white/[0.08] bg-[#111114] p-5">
              <div className="flex items-center gap-4">
                <div className="h-4 w-32 bg-white/[0.06]" />
                <div className="h-4 w-48 bg-white/[0.04]" />
                <div className="ml-auto h-4 w-24 bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && topologies.length === 0 && (
        <div className="border border-white/[0.08] bg-[#111114] py-16 text-center">
          <svg className="mx-auto mb-4 h-12 w-12 text-white/15" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
          </svg>
          <p className="text-[12px] text-white/30">등록된 네트워크 구성도가 없습니다.</p>
        </div>
      )}

      {/* Topology list */}
      {!loading && !error && topologies.length > 0 && (
        <div className="space-y-3">
          {topologies.map((topo) => (
            <div
              key={topo.id}
              className="flex flex-wrap items-center justify-between gap-4 border border-white/[0.08] bg-[#111114] p-5 transition-colors hover:border-white/20"
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <h3 className="truncate text-[13px] font-medium text-[#ededef]">{topo.name}</h3>
                  {topo.generatedByAI && (
                    <Badge variant="neutral" className="text-[10px]">AI</Badge>
                  )}
                </div>
                <p className="truncate text-[12px] text-white/30">
                  {topo.description || '(설명 없음)'}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-white/30">
                  <span>작성자: {topo.user.name || topo.user.email?.split('@')[0] || '알 수 없음'}</span>
                  <span>생성일: {new Date(topo.createdAt).toLocaleDateString('ko-KR')}</span>
                  {topo.assetIds.length > 0 && (
                    <span>연결 자산: {topo.assetIds.length}개</span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  onClick={() => setSelectedTopology(topo)}
                  variant="outline"
                  size="sm"
                >
                  상세
                </Button>
                <Button
                  onClick={() => setDeleteConfirm(topo.id)}
                  variant="danger"
                  size="sm"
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
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            variant="outline"
            size="sm"
          >
            이전
          </Button>
          <span className="px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-white/30">
            {page} / {totalPages}
          </span>
          <Button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            variant="outline"
            size="sm"
          >
            다음
          </Button>
        </div>
      )}

      {/* Detail Modal */}
      {selectedTopology && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSelectedTopology(null)}>
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto border border-white/[0.18] bg-[#111114]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/[0.08] p-6">
              <h2 className="break-keep text-[15px] font-semibold tracking-[-0.02em] text-[#ededef]">{selectedTopology.name}</h2>
              <button onClick={() => setSelectedTopology(null)} className="text-white/30 transition-colors hover:text-white">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div>
                <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">작성자</p>
                <p className="text-[12px] text-white/70">{selectedTopology.user.name || selectedTopology.user.email || '알 수 없음'}</p>
              </div>
              <div>
                <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">설명</p>
                <p className="break-keep text-[12px] text-white/50">{selectedTopology.description || '(없음)'}</p>
              </div>
              <div>
                <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">생성일</p>
                <p className="text-[12px] text-white/50">{new Date(selectedTopology.createdAt).toLocaleString('ko-KR')}</p>
              </div>
              {selectedTopology.prompt && (
                <div>
                  <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">AI 프롬프트</p>
                  <pre className="max-h-32 overflow-y-auto whitespace-pre-wrap border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] text-white/40">{selectedTopology.prompt}</pre>
                </div>
              )}
              <div>
                <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">연결 자산 ID 목록</p>
                <p className="break-all text-[12px] text-white/50">{selectedTopology.assetIds.length > 0 ? selectedTopology.assetIds.join(', ') : '(없음)'}</p>
              </div>
              <div>
                <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">구성도 데이터 (diagramData)</p>
                <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap border border-white/[0.06] bg-white/[0.02] p-3 font-mono text-[11px] text-white/40">
                  {JSON.stringify(selectedTopology.diagramData, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => !deleting && setDeleteConfirm(null)}>
          <div className="w-full max-w-md border border-white/[0.18] bg-[#111114] p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-2 text-[15px] font-semibold tracking-[-0.02em] text-[#ededef]">구성도 삭제</h3>
            <p className="mb-6 break-keep text-[12px] leading-relaxed text-white/40">
              정말 이 네트워크 구성도를 삭제하시겠습니까?<br />
              이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                variant="outline"
                size="sm"
              >
                취소
              </Button>
              <Button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
                variant="danger"
                size="sm"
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

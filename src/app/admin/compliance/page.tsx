'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  objective?: string;
  description?: string;
  requirement?: string;
  keyChecks?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface ComplianceStats {
  domainStats: Array<{ domain: string; _count: { id: number } }>;
  areaStats: Array<{ domain: string; area: string; _count: { id: number } }>;
  totalCount: number;
}

export default function ComplianceManagementPage() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [stats, setStats] = useState<ComplianceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [editingItem, setEditingItem] = useState<ComplianceItem | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const allDomains = Array.from(new Set(items.map(item => item.domain)));
  const allAreas = Array.from(new Set(items.map(item => item.area)));

  useEffect(() => {
    loadData();
    loadStats();
  }, [currentPage, domainFilter, areaFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '50',
      });
      
      if (searchTerm) params.append('search', searchTerm);
      if (domainFilter) params.append('domain', domainFilter);
      if (areaFilter) params.append('area', areaFilter);

      const res = await fetch(`/api/compliance?${params}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (error) {
      console.error('Failed to load compliance items:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await fetch('/api/compliance/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return;
    
    if (!confirm(`${selectedItems.length}개의 항목을 삭제하시겠습니까?`)) return;
    
    try {
      const res = await fetch('/api/compliance/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedItems }),
      });
      
      if (res.ok) {
        setSelectedItems([]);
        loadData();
        loadStats();
      }
    } catch (error) {
      console.error('Bulk delete failed:', error);
    }
  };

  const handleEdit = (item: ComplianceItem) => {
    setEditingItem(item);
    setShowCreateForm(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 이 항목을 삭제하시겠습니까?')) return;
    
    try {
      const res = await fetch(`/api/compliance?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadData();
        loadStats();
      }
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === items.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(items.map(item => item.id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-cyan-400">ISMS 통제항목 관리</h1>
        <Button 
          variant="primary" 
          onClick={() => setShowCreateForm(true)}
        >
          + 통제항목 추가
        </Button>
      </div>

      {/* 통계 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="text-center p-3">
            <p className="text-[10px] text-slate-400 mb-1">전체 항목 수</p>
            <p className="text-2xl font-bold text-cyan-400">{stats.totalCount}</p>
          </Card>
          {stats.domainStats.slice(0, 2).map((stat, index) => (
          <Card key={index} className="text-center p-3">
            <p className="text-[10px] text-slate-400 mb-1">{stat.domain}</p>
            <p className="text-2xl font-bold text-cyan-400">{stat._count.id}</p>
            </Card>
          ))}
        </div>
      )}

      {/* 검색 및 필터 */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <Input
            placeholder="통제항목 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select 
            className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="">모든 도메인</option>
            {allDomains.map(domain => (
              <option key={domain} value={domain}>{domain}</option>
            ))}
          </select>
          <select 
            className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
          >
            <option value="">모든 영역</option>
            {allAreas.map(area => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
          <Button onClick={loadData} variant="outline">검색</Button>
        </div>

        {selectedItems.length > 0 && (
          <div className="flex items-center gap-2 mb-4">
            <Button 
              variant="danger" 
              onClick={handleBulkDelete}
              size="sm"
            >
              {selectedItems.length}개 삭제
            </Button>
            <span className="text-xs text-slate-400">아이템 선택됨</span>
          </div>
        )}
      </Card>

      {/* 테이블 */}
      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2"></th>
                <th className="px-3 py-2 text-slate-300">코드</th>
                <th className="px-3 py-2 text-slate-300">도메인</th>
                <th className="px-3 py-2 text-slate-300">영역</th>
                <th className="px-3 py-2 text-slate-300">제목</th>
                <th className="px-3 py-2 text-slate-300">순서</th>
                <th className="px-3 py-2 text-slate-300">생성일</th>
                <th className="px-3 py-2 text-slate-300">관리</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2"><input type="checkbox" checked={selectedItems.includes(item.id)} onChange={() => toggleSelect(item.id)} /></td>
                  <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{item.code}</td>
                  <td className="px-3 py-2"><span className="bg-blue-900/50 text-blue-300 px-2 py-1 rounded text-xs">{item.domain}</span></td>
                  <td className="px-3 py-2"><span className="bg-green-900/50 text-green-300 px-2 py-1 rounded text-xs">{item.area}</span></td>
                  <td className="px-3 py-2 font-medium text-white">{item.title}</td>
                  <td className="px-3 py-2 text-slate-400">{item.order}</td>
                  <td className="px-3 py-2 text-slate-400">{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleEdit(item)}>수정</Button>
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDelete(item.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && (
            <div className="text-center py-8 text-slate-500">로딩 중...</div>
          )}
          {items.length === 0 && !loading && (
            <div className="text-center py-8 text-slate-500">통제항목이 없습니다.</div>
          )}
        </div>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-1 mt-4">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                className={`px-3 py-1 rounded text-xs ${
                  currentPage === page 
                    ? 'bg-brand-primary text-white' 
                : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
            }`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* 생성/수정 폼 모달 */}
      {(showCreateForm || editingItem) && (
        <Card>
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white">
              {showCreateForm ? '새 통제항목 생성' : '통제항목 수정'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="통제항목 코드"
                value={editingItem?.code || ''}
                onChange={(e) => editingItem && (editingItem.code = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="도메인 (예: 관리체계)"
                value={editingItem?.domain || ''}
                onChange={(e) => editingItem && (editingItem.domain = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="영역 (예: 계정 관리)"
                value={editingItem?.area || ''}
                onChange={(e) => editingItem && (editingItem.area = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="제목"
                value={editingItem?.title || ''}
                onChange={(e) => editingItem && (editingItem.title = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="순서"
                value={editingItem?.order || 0}
                onChange={(e) => editingItem && (editingItem.order = parseInt(e.target.value) || 0)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
              />
              <textarea
                placeholder="통제목적"
                value={editingItem?.objective || ''}
                onChange={(e) => editingItem && (editingItem.objective = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                rows={2}
              />
              <textarea
                placeholder="상세 설명"
                value={editingItem?.description || ''}
                onChange={(e) => editingItem && (editingItem.description = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                rows={3}
              />
              <textarea
                placeholder="요구사항"
                value={editingItem?.requirement || ''}
                onChange={(e) => editingItem && (editingItem.requirement = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                rows={3}
              />
              <textarea
                placeholder="주요확인사항"
                value={editingItem?.keyChecks || ''}
                onChange={(e) => editingItem && (editingItem.keyChecks = e.target.value)}
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => {
                if (editingItem) {
                  // Handle save logic here
                  loadData();
                  setEditingItem(null);
                } else {
                  // Handle create logic here
                  loadData();
                  setShowCreateForm(false);
                }
              }}>
                저장
              </Button>
              <Button variant="outline" onClick={() => {
                setEditingItem(null);
                setShowCreateForm(false);
              }}>
                취소
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
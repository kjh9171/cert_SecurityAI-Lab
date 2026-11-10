'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import PaywallModal from '@/components/plan/PaywallModal';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';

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
  serverAdmin: string | null;
  ipAddresses: string[];
  networkZone: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { diagnostics: number; reports: number; scanScripts: number };
}

const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹',
  CLOUD: '클라우드',
  ENDPOINT: '엔드포인트',
};

const TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  NETWORK: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  DATABASE: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  WEB: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  CLOUD: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-50' },
  ENDPOINT: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
};

export default function Assets() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [form, setForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });
  const [saving, setSaving] = useState(false);
  const [addressError, setAddressError] = useState('');

  // Deletion confirmation state
  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);
  const [deletingAssetCounts, setDeletingAssetCounts] = useState<{ diagnostics: number; reports: number } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [filterTag, setFilterTag] = useState<string>('');
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => { loadAssets(); }, []);

  const loadAssets = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/assets');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '자산 데이터를 불러올 수 없습니다.' }));
        console.error('[Asset Load Error]', error);
        setAssets([]);
        setLoadError(error.message || '자산 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (error) {
      console.error('[Asset API Network Error]', error);
      setAssets([]);
      setLoadError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  const getAllTags = (assets: Asset[]): string[] => {
    const tagsSet = new Set<string>();
    assets.forEach(asset => {
      if (asset.tags) {
        asset.tags.split(',').forEach(tag => {
          const trimmed = tag.trim();
          if (trimmed) tagsSet.add(trimmed);
        });
      }
    });
    return Array.from(tagsSet).sort();
  };

  const filteredAssets = filterTag 
    ? assets.filter(asset => {
        if (!asset.tags) return false;
        return asset.tags.split(',').some(tag => tag.trim() === filterTag);
      })
    : assets;

  const tags = getAllTags(filteredAssets);

  const isValidIp = (value: string): boolean => {
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
    return ipv4Regex.test(value) || domainRegex.test(value);
  };

  const handleSave = async () => {
    if (!form.name || !form.address) {
      toast.error('자산명과 주소 (IP 또는 도메인) 는 필수 항목입니다.');
      return;
    }
    if (!isValidIp(form.address)) {
      setAddressError('올바른 IP 주소 (예: 192.168.1.100) 또는 도메인 (예: example.com) 형식이 아닙니다.');
      return;
    }

    setSaving(true);
    try {
      const method = editingAsset ? 'PATCH' : 'POST';
      const body = editingAsset
        ? { ...form, id: editingAsset.id }
        : { ...form };
      const res = await fetch('/api/assets', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '자산 저장에 실패했습니다.' }));
        console.error('[Asset Save Error]', error);
        
        if (error.message?.includes('Free') || error.message?.includes('플랜')) {
          setPaywallFeature('자산 등록');
          setShowPaywall(true);
        } else {
          toast.error(error.message || '자산 저장에 실패했습니다. 잠시 후 다시 시도해주세요.');
        }
        return;
      }

      toast.success(editingAsset ? '자산이 업데이트되었습니다.' : '자산이 등록되었습니다.', {
        duration: 3000,
      });

      setShowAdd(false);
      setEditingAsset(null);
      setForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });
      loadAssets();
    } catch (error) {
      console.error('[Asset Save Network Error]', error);
      toast.error('네트워크 오류가 발생했습니다. 인터넷 연결을 확인해주세요.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setShowAdd(true);
    setForm({
      name: asset.name,
      type: asset.type,
      address: asset.address,
      description: asset.description || '',
      location: asset.location || '',
      os: asset.os || '',
      tags: asset.tags || '',
      managerName: asset.managerName || '',
      responsiblePerson: asset.responsiblePerson || '',
    });
  };

  const confirmDelete = async (asset: Asset) => {
    setDeletingAsset(asset);
    setDeletingAssetCounts(null);
    // Fetch linked item counts
    try {
      const res = await fetch(`/api/assets/${asset.id}/counts`);
      if (res.ok) {
        const data = await res.json();
        setDeletingAssetCounts({ diagnostics: data.diagnostics || 0, reports: data.reports || 0 });
      } else {
        setDeletingAssetCounts({ diagnostics: 0, reports: 0 });
      }
    } catch {
      setDeletingAssetCounts({ diagnostics: 0, reports: 0 });
    }
  };

  const handleDelete = async () => {
    if (!deletingAsset) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/assets?id=${deletingAsset.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '자산 삭제에 실패했습니다.' }));
        console.error('[Asset Delete Error]', error);
        toast.error(error.message || '자산 삭제 중 오류가 발생했습니다.');
      } else {
        toast.success('자산이 삭제되었습니다.', { duration: 2500 });
        setDeletingAsset(null);
        setDeletingAssetCounts(null);
        loadAssets();
      }
    } catch (error) {
      console.error('[Asset Delete Network Error]', error);
      toast.error('네트워크 오류가 발생했습니다.');
    }
    setDeleting(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        eyebrow="ASSET MANAGEMENT"
        title="자산 관리"
        description="진단 대상 자산을 등록하고 관리하세요."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setShowAdd(true);
              setEditingAsset(null);
              setAddressError('');
              setForm({
                name: '', type: 'SERVER', address: '', description: '', location: '',
                os: '', tags: '', managerName: '', responsiblePerson: '',
              });
            }}
          >
            + 자산 등록
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : loadError ? (
        <Card className="text-center py-12">
          <div className="text-red-400 mb-3">
            <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-text-secondary mb-3">{loadError}</p>
          <Button variant="outline" onClick={loadAssets}>다시 시도</Button>
        </Card>
      ) : filteredAssets.length > 0 ? (
        <>
          {/* Tag Filter */}
          <div className="mb-6 flex flex-wrap gap-2">
            <span className="text-sm font-medium text-text-secondary">태그 필터:</span>
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => setFilterTag(tag)}
                className={`px-3 py-1 text-xs rounded ${
                  filterTag === tag
                    ? 'bg-brand-accent text-white'
                    : 'bg-slate-900/50 text-slate-300 hover:bg-slate-900/70'
                }`}
              >
                #{tag}
              </button>
            ))}
            <button
              onClick={() => setFilterTag('')}
              className="px-3 py-1 text-xs rounded bg-slate-900/50 text-slate-300 hover:bg-slate-900/70"
            >
              전체 보기
            </button>
          </div>

          {/* Asset List */}
          <div className="space-y-4">
            {filteredAssets.map((asset) => {
              const tc = TYPE_COLORS[asset.type] || TYPE_COLORS.SERVER;
              return (
                <Card key={asset.id} className="hover:shadow-md transition-shadow">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl border ${tc.bg} ${tc.text} ${tc.border}`}>
                        <span className="text-lg">🖥️</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-text-primary">{asset.name}</h3>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${tc.bg} ${tc.text} ${tc.border}`}>
                            {TYPE_LABELS[asset.type] || asset.type}
                          </span>
                          <Badge variant={asset.status === 'active' ? 'low' : 'neutral'}>
                            {asset.status === 'active' ? '활성' : asset.status === 'inactive' ? '비활성' : '폐기'}
                          </Badge>
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5">
                          {asset.os || 'OS 미등록'} • {asset.address}
                          {asset.location && ` • ${asset.location}`}
                        </p>
                        {(asset.managerName || asset.responsiblePerson) && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            {asset.managerName && <span className="inline-flex items-center gap-0.5">👤 관리자: {asset.managerName}</span>}
                            {asset.managerName && asset.responsiblePerson && <span className="mx-1">·</span>}
                            {asset.responsiblePerson && <span className="inline-flex items-center gap-0.5">📋 책임자: {asset.responsiblePerson}</span>}
                          </p>
                        )}
                        {asset.description && (
                          <p className="text-xs text-text-secondary mt-1 line-clamp-1">{asset.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        variant="outline"
                        className="text-xs py-1.5 h-auto"
                        onClick={() => handleEdit(asset)}
                      >
                        수정
                      </Button>
                      <Button
                        variant="outline"
                        className="text-xs py-1.5 h-auto text-red-400 border-red-400/30 hover:bg-red-500/10"
                        onClick={() => confirmDelete(asset)}
                      >
                        삭제
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      ) : (
        <Card>
          <EmptyState
            icon={
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            }
            title="등록된 자산이 없습니다"
            description="첫 번째 자산을 등록하면 보안 진단을 바로 시작할 수 있습니다."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setShowAdd(true);
                  setEditingAsset(null);
                  setAddressError('');
                  setForm({
                    name: '', type: 'SERVER', address: '', description: '', location: '',
                    os: '', tags: '', managerName: '', responsiblePerson: '',
                  });
                }}
              >
                + 자산 등록
              </Button>
            }
          />
        </Card>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold text-white">
                {editingAsset ? '자산 수정' : '새 자산 등록'}
              </h2>
              <button
                onClick={() => { setShowAdd(false); setEditingAsset(null); setAddressError(''); }}
                className="text-slate-400 hover:text-white transition-colors text-xl leading-none"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">자산명 *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="예：WebServer-01"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">유형 *</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                >
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">주소 (IP 또는 도메인) *</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => {
                    setForm({ ...form, address: e.target.value });
                    setAddressError('');
                  }}
                  className={`w-full bg-slate-800 border rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent ${
                    addressError ? 'border-red-500' : 'border-slate-700'
                  }`}
                  placeholder="예：192.168.1.100"
                />
                {addressError && (
                  <p className="text-red-400 text-[10px] mt-1">{addressError}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">운영체제</label>
                  <input
                    type="text"
                    value={form.os}
                    onChange={(e) => setForm({ ...form, os: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="예：Ubuntu 22.04"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">위치</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="예：AWS Seoul"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">담당 관리자</label>
                  <input
                    type="text"
                    value={form.managerName}
                    onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="예：김관리"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">책임자</label>
                  <input
                    type="text"
                    value={form.responsiblePerson}
                    onChange={(e) => setForm({ ...form, responsiblePerson: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="예：최책임"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">설명</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
                  rows={2}
                  placeholder="자산에 대한 설명을 입력하세요."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">태그 (쉼표로 구분)</label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="예：운영，웹서버，프로덕션"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
              <button
                onClick={() => { setShowAdd(false); setEditingAsset(null); setAddressError(''); }}
                className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-brand-accent hover:bg-brand-accent/80 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-md"
              >
                {saving ? '저장 중...' : editingAsset ? '수정 완료' : '등록하기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deletion Cascade Confirmation Modal */}
      {deletingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => !deleting && setDeletingAsset(null)}>
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-red-400 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                자산 삭제
              </h2>
              <button onClick={() => !deleting && setDeletingAsset(null)} className="text-slate-400 hover:text-white transition-colors text-xl leading-none">&times;</button>
            </div>
            <p className="text-sm text-slate-300 mb-2">
              <strong className="text-white">{deletingAsset.name}</strong> ({deletingAsset.address}) 자산을 삭제하시겠습니까?
            </p>
            <p className="text-xs text-red-400 mb-4 font-medium">이 작업은 되돌릴 수 없습니다.</p>

            {/* Linked Items Warning */}
            {deletingAssetCounts ? (
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 mb-4 space-y-2">
                <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  연결된 데이터가 함께 영향을 받습니다
                </p>
                <div className="space-y-1 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>진단(Diagnostic) 기록</span>
                    <span className={deletingAssetCounts.diagnostics > 0 ? 'text-amber-400 font-bold' : ''}>{deletingAssetCounts.diagnostics}건</span>
                  </div>
                  <div className="flex justify-between">
                    <span>보고서(Report)</span>
                    <span className={deletingAssetCounts.reports > 0 ? 'text-amber-400 font-bold' : ''}>{deletingAssetCounts.reports}건</span>
                  </div>
                </div>
                {(deletingAssetCounts.diagnostics > 0 || deletingAssetCounts.reports > 0) && (
                  <p className="text-[10px] text-slate-500 mt-1">이 데이터들은 자산 참조가 제거되지만 데이터베이스에 유지됩니다.</p>
                )}
              </div>
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 mb-4 flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-slate-400 ml-2">연결된 데이터 확인 중...</span>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                onClick={() => { setDeletingAsset(null); setDeletingAssetCounts(null); }}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting || !deletingAssetCounts}
                className="px-5 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-1.5"
              >
                {deleting ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> 삭제 중...</>
                ) : (
                  '영구 삭제'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature={paywallFeature}
        title="자산 등록 제한"
        description={`Free 플랜은 자산 1 개까지 등록 가능합니다. "${paywallFeature}" 기능을 이용하려면 Pro 플랜으로 업그레이드하세요.`}
      />
    </div>
  );
}

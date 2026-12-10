'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import PaywallModal from '@/components/plan/PaywallModal';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { AssetRegistryPanel } from '@/components/security/AssetRegistryPanel';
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
  SERVER: { bg: 'bg-transparent', text: 'text-[#666666]', border: 'border-[#d9dde3]' },
  NETWORK: { bg: 'bg-transparent', text: 'text-[#666666]', border: 'border-[#d9dde3]' },
  DATABASE: { bg: 'bg-transparent', text: 'text-[#666666]', border: 'border-[#d9dde3]' },
  WEB: { bg: 'bg-transparent', text: 'text-[#666666]', border: 'border-[#d9dde3]' },
  CLOUD: { bg: 'bg-transparent', text: 'text-[#666666]', border: 'border-[#d9dde3]' },
  ENDPOINT: { bg: 'bg-transparent', text: 'text-[#666666]', border: 'border-[#d9dde3]' },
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
    <div className="space-y-6">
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

      <AssetRegistryPanel />

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : loadError ? (
        <Card className="py-12 text-center">
          <div className="mb-3 text-[#dc2626]">
            <svg className="mx-auto h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="mb-3 break-keep text-[12px] text-[#737373]">{loadError}</p>
          <Button variant="outline" onClick={loadAssets}>다시 시도</Button>
        </Card>
      ) : filteredAssets.length > 0 ? (
        <>
          {/* Tag Filter */}
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#929292]">태그 필터</span>
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => setFilterTag(tag)}
                className={`border px-2.5 py-1 font-mono text-[10px] transition-colors duration-300 ${
                  filterTag === tag
                    ? 'border-[#10b981] text-[#0f172a]'
                    : 'border-[#e2e8f0] text-[#7d7d7d] hover:border-[#10b981]/40 hover:text-[#10b981]/60'
                }`}
              >
                #{tag}
              </button>
            ))}
            <button
              onClick={() => setFilterTag('')}
              className="border border-[#e2e8f0] px-2.5 py-1 font-mono text-[10px] text-[#7d7d7d] transition-colors duration-300 hover:border-[#10b981]/40 hover:text-[#10b981]/60"
            >
              전체 보기
            </button>
          </div>

          {/* Asset List */}
          <div className="space-y-3">
            {filteredAssets.map((asset) => {
              const tc = TYPE_COLORS[asset.type] || TYPE_COLORS.SERVER;
              return (
                <Card key={asset.id}>
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 items-start gap-4">
                      <div className={`shrink-0 border p-2 ${tc.bg} ${tc.text} ${tc.border}`}>
                        <span className="text-base">🖥️</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-keep text-[13px] font-medium text-[#3a3a3a]">{asset.name}</h3>
                          <span className={`border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${tc.bg} ${tc.text} ${tc.border}`}>
                            {TYPE_LABELS[asset.type] || asset.type}
                          </span>
                          <Badge variant={asset.status === 'active' ? 'low' : 'neutral'}>
                            {asset.status === 'active' ? '활성' : asset.status === 'inactive' ? '비활성' : '폐기'}
                          </Badge>
                        </div>
                        <p className="mt-1 break-all font-mono text-[10px] text-[#888888]">
                          {asset.os || 'OS 미등록'} · {asset.address}
                          {asset.location && ` · ${asset.location}`}
                        </p>
                        {(asset.managerName || asset.responsiblePerson) && (
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#888888]">
                            {asset.managerName && <span>관리자: {asset.managerName}</span>}
                            {asset.responsiblePerson && <span>책임자: {asset.responsiblePerson}</span>}
                          </p>
                        )}
                        {asset.description && (
                          <p className="mt-1 line-clamp-1 break-keep text-[11px] text-[#888888]">{asset.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(asset)}
                      >
                        수정
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#e2e8f0] bg-white p-6">
            <div className="mb-5 flex items-center justify-between border-b border-[#e2e8f0] pb-4">
              <h2 className="text-[14px] font-medium text-[#1a1a1a]">
                {editingAsset ? '자산 수정' : '새 자산 등록'}
              </h2>
              <button
                onClick={() => { setShowAdd(false); setEditingAsset(null); setAddressError(''); }}
                aria-label="닫기"
                className="flex h-7 w-7 items-center justify-center border border-[#e2e8f0] text-[#737373] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">자산명 *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
                  placeholder="예：WebServer-01"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">유형 *</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none"
                >
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">주소 (IP 또는 도메인) *</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => {
                    setForm({ ...form, address: e.target.value });
                    setAddressError('');
                  }}
                  className={`w-full border bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none ${
                    addressError ? 'border-[#dc2626]' : 'border-[#e2e8f0]'
                  }`}
                  placeholder="예：192.168.1.100"
                />
                {addressError && (
                  <p className="text-red-600 text-[10px] mt-1">{addressError}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">운영체제</label>
                  <input
                    type="text"
                    value={form.os}
                    onChange={(e) => setForm({ ...form, os: e.target.value })}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
                    placeholder="예：Ubuntu 22.04"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">위치</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
                    placeholder="예：AWS Seoul"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">담당 관리자</label>
                  <input
                    type="text"
                    value={form.managerName}
                    onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
                    placeholder="예：김관리"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">책임자</label>
                  <input
                    type="text"
                    value={form.responsiblePerson}
                    onChange={(e) => setForm({ ...form, responsiblePerson: e.target.value })}
                    className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
                    placeholder="예：최책임"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">설명</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none resize-none"
                  rows={2}
                  placeholder="자산에 대한 설명을 입력하세요."
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">태그 (쉼표로 구분)</label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
                  placeholder="예：운영，웹서버，프로덕션"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#e2e8f0] pt-4">
              <button
                onClick={() => { setShowAdd(false); setEditingAsset(null); setAddressError(''); }}
                className="border border-[#d1d5db] px-4 py-2 text-[12px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981] hover:text-[#10b981]"
              >
                취소
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="border border-[#10b981] bg-[#10b981] px-5 py-2 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? '저장 중...' : editingAsset ? '수정 완료' : '등록하기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deletion Cascade Confirmation Modal */}
      {deletingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => !deleting && setDeletingAsset(null)}>
          <div className="w-full max-w-md border border-[#e2e8f0] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between border-b border-[#e2e8f0] pb-4">
              <h2 className="flex items-center gap-2 text-[14px] font-medium text-[#dc2626]">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                자산 삭제
              </h2>
              <button onClick={() => !deleting && setDeletingAsset(null)} aria-label="닫기" className="flex h-7 w-7 items-center justify-center border border-[#e2e8f0] text-[#737373] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]">&times;</button>
            </div>
            <p className="mb-2 break-keep text-[12px] text-[#666666]">
              <strong className="font-medium text-[#3a3a3a]">{deletingAsset.name}</strong> ({deletingAsset.address}) 자산을 삭제하시겠습니까?
            </p>
            <p className="mb-4 break-keep font-mono text-[10px] uppercase tracking-[0.06em] text-[#dc2626]">이 작업은 되돌릴 수 없습니다.</p>

            {/* Linked Items Warning */}
            {deletingAssetCounts ? (
              <div className="mb-4 space-y-2 border border-[#e2e8f0] p-3">
                <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-amber-600/80">
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  연결된 데이터가 함께 영향을 받습니다
                </p>
                <div className="space-y-1 text-[11px] text-[#7d7d7d]">
                  <div className="flex justify-between">
                    <span>진단(Diagnostic) 기록</span>
                    <span className={deletingAssetCounts.diagnostics > 0 ? 'text-amber-600/80' : ''}>{deletingAssetCounts.diagnostics}건</span>
                  </div>
                  <div className="flex justify-between">
                    <span>보고서(Report)</span>
                    <span className={deletingAssetCounts.reports > 0 ? 'text-amber-600/80' : ''}>{deletingAssetCounts.reports}건</span>
                  </div>
                </div>
                {(deletingAssetCounts.diagnostics > 0 || deletingAssetCounts.reports > 0) && (
                  <p className="mt-1 break-keep text-[10px] text-[#929292]">이 데이터들은 자산 참조가 제거되지만 데이터베이스에 유지됩니다.</p>
                )}
              </div>
            ) : (
              <div className="mb-4 flex items-center justify-center border border-[#e2e8f0] p-4">
                <div className="h-3.5 w-3.5 animate-spin border border-[#d1d5db] border-t-white" />
                <span className="ml-2 font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">연결된 데이터 확인 중...</span>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                onClick={() => { setDeletingAsset(null); setDeletingAssetCounts(null); }}
                disabled={deleting}
                className="border border-[#d1d5db] px-4 py-2 text-[12px] font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981] hover:text-[#10b981] disabled:opacity-40"
              >
                취소
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting || !deletingAssetCounts}
                className="flex items-center gap-1.5 border border-[#dc2626]/40 bg-transparent px-5 py-2 text-[12px] font-medium text-[#dc2626] transition-colors duration-300 hover:border-[#dc2626] hover:bg-[#dc2626]/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deleting ? (
                  <><div className="h-3.5 w-3.5 animate-spin border border-current border-t-transparent" /> 삭제 중...</>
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

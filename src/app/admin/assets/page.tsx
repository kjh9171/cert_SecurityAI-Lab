'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface AssetRecord {
  id: string; name: string; type: string; address: string; status: string; createdAt: string;
  user: { name: string | null; email: string | null };
}

const FIELD_CLASS = 'w-full border border-white/[0.08] bg-transparent px-3 py-2 text-[12px] text-white placeholder:text-white/20 focus:border-white/50 focus:outline-none';
const LABEL_CLASS = 'mb-1 block font-mono text-[9px] uppercase tracking-[0.14em] text-white/30';

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [assetForm, setAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });

  useEffect(() => { loadAssets(); }, []);

  const loadAssets = async () => {
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/admin?tab=assets', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const d = await res.json();
        setAssets(d.assets || []);
      } else {
        setLoadError(`API 오류 (${res.status}): 데이터를 불러올 수 없습니다.`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof Error && err.name === 'AbortError') {
        setLoadError('요청 시간이 초과되었습니다. 서버 상태를 확인해주세요.');
      } else {
        setLoadError('서버 연결에 실패했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">Admin / Assets</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">자산 관리</h1>
        </div>
        <div className="border border-[#e5484d]/30 bg-[#e5484d]/[0.04] p-8 text-center">
          <svg className="mx-auto mb-4 h-6 w-6 text-[#f87171]/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f87171]">데이터 로딩 실패</p>
          <p className="mb-4 break-keep text-[12px] text-white/40">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadAssets(); }} className="border border-white/20 bg-transparent px-4 py-2 text-[12px] font-medium text-white/80 transition-colors hover:border-white hover:text-white">다시 시도</button>
        </div>
      </div>
    );
  }

  const handleCreateAsset = async () => {
    if (!assetForm.name || !assetForm.address) return;
    try {
      const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'createAsset', ...assetForm }) });
      if (res.ok) { setShowAssetForm(false); setAssetForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' }); loadAssets(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm('정말 이 자산을 삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/admin?assetId=${assetId}`, { method: 'DELETE' }); if (res.ok) loadAssets(); } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">Admin / Assets</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">진단자산 관리</h1>
        </div>
        {!showAssetForm && <Button variant="outline" size="sm" onClick={() => setShowAssetForm(true)}>+ 자산 추가</Button>}
      </div>
      {showAssetForm && (
        <Card>
          <div className="space-y-3">
            <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">새 자산 추가</h4>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LABEL_CLASS}>자산명 *</label><input type="text" value={assetForm.name} onChange={(e) => setAssetForm({...assetForm, name: e.target.value})} className={FIELD_CLASS} /></div>
              <div><label className={LABEL_CLASS}>유형</label>
                <select value={assetForm.type} onChange={(e) => setAssetForm({...assetForm, type: e.target.value})} className={`${FIELD_CLASS} [&>option]:bg-[#111114] [&>option]:text-white`}>
                  <option value="SERVER">서버</option><option value="NETWORK">네트워크</option><option value="DATABASE">데이터베이스</option><option value="WEB">웹</option><option value="CLOUD">클라우드</option><option value="ENDPOINT">엔드포인트</option>
                </select></div>
              <div className="md:col-span-2"><label className={LABEL_CLASS}>주소 *</label><input type="text" value={assetForm.address} onChange={(e) => setAssetForm({...assetForm, address: e.target.value})} className={FIELD_CLASS} placeholder="IP 또는 도메인" /></div>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={handleCreateAsset}>자산 추가</Button>
              <Button variant="outline" size="sm" onClick={() => setShowAssetForm(false)}>취소</Button>
            </div>
          </div>
        </Card>
      )}
      <Card>
        <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">전체 자산 ({assets.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-white/[0.08] font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">
              <tr>
                <th className="px-3 py-2.5 font-normal">이름</th><th className="px-3 py-2.5 font-normal">유형</th><th className="px-3 py-2.5 font-normal">주소</th>
                <th className="px-3 py-2.5 font-normal">상태</th><th className="px-3 py-2.5 font-normal">사용자</th><th className="px-3 py-2.5 font-normal">생성일</th><th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id} className="border-b border-white/[0.08] transition-colors hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5 font-medium text-[#ededef]">{asset.name}</td>
                  <td className="px-3 py-2.5"><Badge variant="neutral">{asset.type}</Badge></td>
                  <td className="px-3 py-2.5 font-mono text-[10px] text-white/40">{asset.address}</td>
                  <td className="px-3 py-2.5"><Badge variant={asset.status === 'active' ? 'low' : 'medium'}>{asset.status === 'active' ? '활성' : '비활성'}</Badge></td>
                  <td className="px-3 py-2.5 text-white/40">{asset.user?.name || asset.user?.email || '-'}</td>
                  <td className="px-3 py-2.5 text-white/40">{new Date(asset.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <Button variant="danger" size="sm" className="h-7 px-2 text-[10px]" onClick={() => handleDeleteAsset(asset.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {assets.length === 0 && <div className="py-8 text-center text-[12px] text-white/30">등록된 자산이 없습니다.</div>}
        </div>
      </Card>
    </div>
  );
}

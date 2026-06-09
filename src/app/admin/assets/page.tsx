'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface AssetRecord {
  id: string; name: string; type: string; address: string; status: string; createdAt: string;
  user: { name: string | null; email: string | null };
}

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [assetForm, setAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });
  const [editingAsset, setEditingAsset] = useState<string | null>(null);
  const [editAssetForm, setEditAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '', status: 'active' });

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
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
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
        <h1 className="text-2xl font-bold text-cyan-400">자산 관리</h1>
        <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 mx-auto flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <p className="text-red-400 font-semibold mb-2">데이터 로딩 실패</p>
          <p className="text-sm text-slate-400 mb-4">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadAssets(); }} className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-bold hover:bg-cyan-600 transition">다시 시도</button>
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

  const handleUpdateAsset = async () => {
    if (!editingAsset || !editAssetForm.name) return;
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'updateAsset', id: editingAsset, ...editAssetForm }) });
      if (res.ok) { setEditingAsset(null); loadAssets(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm('정말 이 자산을 삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/admin?assetId=${assetId}`, { method: 'DELETE' }); if (res.ok) loadAssets(); } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">진단자산 관리</h1>
        {!showAssetForm && <Button variant="outline" className="text-xs" onClick={() => setShowAssetForm(true)}>+ 자산 추가</Button>}
      </div>
      {showAssetForm && (
        <Card>
          <div className="space-y-3">
            <h4 className="text-xs font-medium text-white">새 자산 추가</h4>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-slate-400 block mb-1">자산명 *</label><input type="text" value={assetForm.name} onChange={(e) => setAssetForm({...assetForm, name: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" /></div>
              <div><label className="text-xs text-slate-400 block mb-1">유형</label>
                <select value={assetForm.type} onChange={(e) => setAssetForm({...assetForm, type: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                  <option value="SERVER">서버</option><option value="NETWORK">네트워크</option><option value="DATABASE">데이터베이스</option><option value="WEB">웹</option><option value="CLOUD">클라우드</option><option value="ENDPOINT">엔드포인트</option>
                </select></div>
              <div className="md:col-span-2"><label className="text-xs text-slate-400 block mb-1">주소 *</label><input type="text" value={assetForm.address} onChange={(e) => setAssetForm({...assetForm, address: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="IP 또는 도메인" /></div>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" className="text-xs py-2" onClick={handleCreateAsset}>자산 추가</Button>
              <Button variant="outline" className="text-xs py-2" onClick={() => setShowAssetForm(false)}>취소</Button>
            </div>
          </div>
        </Card>
      )}
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">전체 자산 ({assets.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2">이름</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">주소</th>
                <th className="px-3 py-2">상태</th><th className="px-3 py-2">사용자</th><th className="px-3 py-2">생성일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white">{asset.name}</td>
                  <td className="px-3 py-2"><Badge variant="neutral">{asset.type}</Badge></td>
                  <td className="px-3 py-2 text-slate-400 font-mono text-[10px]">{asset.address}</td>
                  <td className="px-3 py-2"><Badge variant={asset.status === 'active' ? 'low' : 'medium'}>{asset.status === 'active' ? '활성' : '비활성'}</Badge></td>
                  <td className="px-3 py-2 text-slate-400">{asset.user?.name || asset.user?.email || '-'}</td>
                  <td className="px-3 py-2 text-slate-400">{new Date(asset.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteAsset(asset.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {assets.length === 0 && <div className="text-center py-8 text-slate-500">등록된 자산이 없습니다.</div>}
        </div>
      </Card>
    </div>
  );
}

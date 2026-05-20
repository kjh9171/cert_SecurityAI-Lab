import React, { useState, useEffect } from 'react';
import { assets as assetsApi } from '../services/api';

export default function AssetsPage() {
  const [assetList, setAssetList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'linux', ip_address: '', os: 'RedHat Enterprise 8.5', port: 22 });

  const fetchAssets = () => {
    setLoading(true);
    assetsApi.list().then(setAssetList).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAssets(); }, []);

  const handleAdd = async () => {
    if (!form.name || !form.ip_address) return;
    await assetsApi.create(form);
    setShowAdd(false);
    setForm({ name: '', type: 'linux', ip_address: '', os: 'RedHat Enterprise 8.5', port: 22 });
    fetchAssets();
  };

  const handleDelete = async (id: string) => {
    if (confirm('자산을 삭제하시겠습니까?')) {
      await assetsApi.remove(id);
      fetchAssets();
    }
  };

  const typeBadge = (type: string) => {
    const config: Record<string, { bg: string; text: string; label: string }> = {
      linux: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Linux' },
      windows: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Windows' },
      network: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Network' },
    };
    return config[type] || { bg: 'bg-gray-100', text: 'text-gray-700', label: type };
  };

  if (loading) return <div className="animate-pulse space-y-4">{Array(3).fill(0).map((_, i) => <div key={i} className="h-24 bg-gray-200 rounded-xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">자산 관리</h1>
          <p className="text-sm text-gray-500">보안 진단 대상 시스템을 등록하고 관리합니다.</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          자산 등록
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {assetList.map((asset) => {
          const badge = typeBadge(asset.type);
          return (
            <div key={asset.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl border ${badge.bg} ${badge.text}`}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900 text-sm">{asset.name}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${badge.bg} ${badge.text}`}>{badge.label}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{asset.os || 'Unknown'} • {asset.ip_address}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {asset.score !== null && (
                  <span className="text-sm font-bold" style={{ color: asset.score < 60 ? '#EF4444' : asset.score < 80 ? '#F59E0B' : '#10B981' }}>
                    {asset.score}점
                  </span>
                )}
                <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${asset.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {asset.status === 'done' ? '진단 완료' : '대기'}
                </span>
                <button onClick={() => handleDelete(asset.id)}
                  className="px-3 py-1.5 border border-red-200 text-red-500 hover:bg-red-50 rounded-lg text-xs font-semibold transition">
                  삭제
                </button>
              </div>
            </div>
          );
        })}
        {assetList.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-lg font-medium mb-1">등록된 자산이 없습니다.</p>
            <p className="text-sm">자산 등록 버튼을 눌러 보안 진단 대상을 추가하세요.</p>
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-gray-900">신규 자산 등록</h3>
            <div className="space-y-3 text-xs">
              <div><label className="block text-gray-500 font-semibold mb-1">호스트명</label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="ex) prod-web-01" className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" />
              </div>
              <div><label className="block text-gray-500 font-semibold mb-1">IP 주소</label>
                <input type="text" value={form.ip_address} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} placeholder="ex) 192.168.1.100" className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" />
              </div>
              <div><label className="block text-gray-500 font-semibold mb-1">유형</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white outline-none focus:border-blue-500">
                  <option value="linux">Linux Server</option>
                  <option value="windows">Windows Server</option>
                  <option value="network">Network Device</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 text-xs pt-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-gray-300 text-gray-600 font-bold rounded-lg hover:bg-gray-50 transition">취소</button>
              <button onClick={handleAdd} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition">등록 완료</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

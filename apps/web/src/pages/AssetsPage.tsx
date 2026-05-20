import React, { useState, useEffect } from 'react';
import { assets as assetsApi } from '../services/api';

export default function AssetsPage() {
  const [assetList, setAssetList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'linux', ip_address: '', os: 'RedHat Enterprise 8.5', port: 22 });
  const [filter, setFilter] = useState<'all' | 'linux' | 'windows' | 'network'>('all');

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
    if (confirm('정말로 이 자산을 삭제하시겠습니까?')) {
      await assetsApi.remove(id);
      fetchAssets();
    }
  };

  const filteredAssets = filter === 'all' ? assetList : assetList.filter(a => a.type === filter);

  const stats = {
    total: assetList.length,
    linux: assetList.filter(a => a.type === 'linux').length,
    windows: assetList.filter(a => a.type === 'windows').length,
    network: assetList.filter(a => a.type === 'network').length,
    scanned: assetList.filter(a => a.status === 'done').length,
  };

  const typeConfig: Record<string, { bg: string; text: string; icon: string }> = {
    linux: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10 10S2 17.52 2 12zm10 9c0-1.1-.9-2-2-2s-2 .9-2 2 .9 2 2 2 2-.9 2-2zm-8-6c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1s1-.45 1-1V6c0-.55-.45-1-1-1z' },
    windows: { bg: 'bg-blue-100', text: 'text-blue-700', icon: 'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zm0 2v14h16V5H4zm2 2h3v3H6V7zm0 5h3v3H6v-3zm5-5h6v6h-6V7z' },
    network: { bg: 'bg-amber-100', text: 'text-amber-700', icon: 'M12 2C8.13 2 5 5.13 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.87-3.13-7-7-7z' },
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-gray-400';
    if (score < 60) return 'text-red-500';
    if (score < 80) return 'text-amber-500';
    return 'text-emerald-500';
  };

  const getScoreBg = (score: number | null) => {
    if (score === null) return 'bg-gray-100 text-gray-500';
    if (score < 60) return 'bg-red-100 text-red-700';
    if (score < 80) return 'bg-amber-100 text-amber-700';
    return 'bg-emerald-100 text-emerald-700';
  };

  if (loading) return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-gray-200 rounded-xl animate-pulse" />)}</div>
      <div className="grid grid-cols-2 gap-4">{Array(4).fill(0).map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-xl animate-pulse" />)}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">자산 관리</h1>
          <p className="text-sm text-gray-500">보안 진단 대상 시스템을 등록하고 관리합니다</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition shadow-sm hover:shadow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
          신규 자산 등록
        </button>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
            <span className="text-xs text-gray-500">전체 자산</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="text-xs text-gray-500">Linux</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.linux}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
            <span className="text-xs text-gray-500">Windows</span>
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.windows}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-amber-500"></div>
            <span className="text-xs text-gray-500">Network</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{stats.network}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-purple-500"></div>
            <span className="text-xs text-gray-500">진단 완료</span>
          </div>
          <p className="text-2xl font-bold text-purple-600">{stats.scanned}</p>
        </div>
      </div>

      {/* 필터 */}
      <div className="flex gap-2">
        {(['all', 'linux', 'windows', 'network'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === f ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}>
            {f === 'all' ? '전체' : f === 'linux' ? 'Linux' : f === 'windows' ? 'Windows' : 'Network'}
          </button>
        ))}
      </div>

      {/* 자산 리스트 */}
      {filteredAssets.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-16 text-center shadow-sm">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
              <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
            </svg>
          </div>
          <p className="text-gray-500 font-medium mb-1">등록된 자산이 없습니다</p>
          <p className="text-sm text-gray-400">신규 자산 등록 버튼을 눌러 보안 진단 대상을 추가하세요</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map((asset) => {
            const config = typeConfig[asset.type] || typeConfig.linux;
            return (
              <div key={asset.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl ${config.bg}`}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={config.text}>
                      <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
                    </svg>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getScoreBg(asset.score)}`}>
                    {asset.score !== null ? `${asset.score}점` : '미진단'}
                  </span>
                </div>
                
                <h3 className="font-bold text-gray-900 text-lg mb-1">{asset.name}</h3>
                <p className="text-sm text-gray-500 mb-3">{asset.os || 'Unknown OS'}</p>
                
                <div className="flex items-center justify-between text-xs text-gray-400 mb-4">
                  <span className="flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1118 0z"/><circle cx="12" cy="10" r="3"/>
                    </svg>
                    {asset.ip_address}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                    </svg>
                    {asset.status === 'done' ? '진단 완료' : '대기중'}
                  </span>
                </div>

                {asset.critical > 0 && (
                  <div className="flex gap-2 mb-4">
                    {asset.critical > 0 && <span className="text-[10px] px-2 py-1 bg-red-100 text-red-700 rounded font-medium">치명 {asset.critical}</span>}
                    {asset.high > 0 && <span className="text-[10px] px-2 py-1 bg-amber-100 text-amber-700 rounded font-medium">높음 {asset.high}</span>}
                    {asset.medium > 0 && <span className="text-[10px] px-2 py-1 bg-blue-100 text-blue-700 rounded font-medium">보통 {asset.medium}</span>}
                  </div>
                )}

                <button onClick={() => handleDelete(asset.id)}
                  className="w-full py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition">
                  삭제
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 모달 */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">신규 자산 등록</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">호스트명 *</label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} 
                  placeholder="ex) prod-web-01" 
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">IP 주소 *</label>
                <input type="text" value={form.ip_address} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} 
                  placeholder="ex) 192.168.1.100" 
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">유형</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} 
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                  <option value="linux">Linux Server</option>
                  <option value="windows">Windows Server</option>
                  <option value="network">Network Device</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">운영체제</label>
                <input type="text" value={form.os} onChange={e => setForm(f => ({ ...f, os: e.target.value }))} 
                  placeholder="ex) CentOS 7.9" 
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition">
                취소
              </button>
              <button onClick={handleAdd} disabled={!form.name || !form.ip_address} 
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed">
                등록 완료
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
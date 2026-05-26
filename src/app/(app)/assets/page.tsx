'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import PaywallModal from '@/components/plan/PaywallModal';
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
  createdAt: string;
  updatedAt: string;
  _count?: { scanUploads: number };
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
  CLOUD: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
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

  const [filterTag, setFilterTag] = useState<string>('');
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState('');
  const [scriptGuideAsset, setScriptGuideAsset] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const SCRIPTS: Record<string, { file: string; scp: (ip: string) => string; cmd: string; items: number; output: string }> = {
    SERVER: { file: 'secuaudit-server.sh', scp: (ip) => `scp secuaudit-server.sh user@${ip}:/tmp/`, cmd: 'cd /tmp && sudo bash secuaudit-server.sh', items: 647, output: 'secuaudit_result.json' },
    NETWORK: { file: 'secuaudit-network.sh', scp: (ip) => `scp secuaudit-network.sh admin@${ip}:/tmp/`, cmd: 'cd /tmp && bash secuaudit-network.sh', items: 203, output: 'secuaudit_result.json' },
    DATABASE: { file: 'secuaudit-database.sh', scp: (ip) => `scp secuaudit-database.sh dba@${ip}:/tmp/`, cmd: 'cd /tmp && sudo bash secuaudit-database.sh', items: 312, output: 'secuaudit_result.json' },
    WEB: { file: 'secuaudit-web.sh', scp: (ip) => `scp secuaudit-web.sh user@${ip}:/tmp/`, cmd: 'cd /tmp && sudo bash secuaudit-web.sh', items: 421, output: 'secuaudit_result.json' },
    CLOUD: { file: 'secuaudit-cloud.sh', scp: (ip) => `scp secuaudit-cloud.sh user@${ip}:/tmp/`, cmd: 'cd /tmp && bash secuaudit-cloud.sh', items: 289, output: 'secuaudit_result.json' },
    ENDPOINT: { file: 'secuaudit-endpoint.sh', scp: (ip) => `scp secuaudit-endpoint.sh user@${ip}:/tmp/`, cmd: 'cd /tmp && bash secuaudit-endpoint.sh', items: 156, output: 'secuaudit_result.json' },
  };

  useEffect(() => { loadAssets(); }, []);

    const loadAssets = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/assets');
        if (!res.ok) {
          const error = await res.json().catch(() => ({ message: '자산 데이터를 불러올 수 없습니다.' }));
          console.error('[Asset Load Error]', error);
          // Show error state but don't crash
          setAssets([]);
        } else {
          const data = await res.json();
          setAssets(data.assets || []);
        }
      } catch (error) {
        console.error('[Asset API Network Error]', error);
        // Network error - show empty state
        setAssets([]);
      } finally {
        setLoading(false);
      }
    };

  // Extract unique tags from all assets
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

  // Filter assets by selected tag
  const filteredAssets = filterTag 
    ? assets.filter(asset => {
        if (!asset.tags) return false;
        return asset.tags.split(',').some(tag => tag.trim() === filterTag);
      })
    : assets;

  // Get tags for filtered assets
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
      const body = editingAsset ? { ...form, id: editingAsset.id } : form;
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

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) return;
    
    try {
      const res = await fetch(`/api/assets?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '자산 삭제에 실패했습니다.' }));
        console.error('[Asset Delete Error]', error);
        toast.error(error.message || '자산 삭제 중 오류가 발생했습니다.');
      } else {
        toast.success('자산이 삭제되었습니다.', { duration: 2500 });
        loadAssets();
      }
    } catch (error) {
      console.error('[Asset Delete Network Error]', error);
      toast.error('네트워크 오류가 발생했습니다.');
    }
  };

   return (
     <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">자산 관리</h1>
          <p className="text-sm text-text-secondary mt-1">진단 대상 자산을 등록하고 관리하세요.</p>
        </div>
        <Button variant="primary" onClick={() => { setShowAdd(true); setEditingAsset(null); setAddressError(''); setForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' }); }}>
          + 자산 등록
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block w-10 h-10 border-4 border-brand-primary/30 border-t-brand-primary rounded-full animate-spin mb-3"></div>
          <p className="text-text-secondary">자산 목록을 불러오는 중입니다...</p>
        </div>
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
                            <Badge level={asset.status === 'active' ? 'low' : 'neutral'}>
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
                          className="text-xs py-1.5 h-auto"
                          onClick={() => setScriptGuideAsset(scriptGuideAsset === asset.id ? null : asset.id)}
                        >
                          {scriptGuideAsset === asset.id ? '가이드 접기' : '스크립트 가이드'}
                        </Button>
                        <Button variant="outline" className="text-xs py-1.5 h-auto text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(asset.id)}>
                          삭제
                        </Button>
                      </div>
                    </div>

                    {scriptGuideAsset === asset.id && (
                      <div className="mt-4 pt-4 border-t border-gray-100 space-y-4 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5 shadow-xs">
                            <span className="text-[10px] text-blue-600 font-bold uppercase">Step 1. 스크립트 확보</span>
                            <p className="text-gray-500 font-medium">검합 가이드 전용 파일을 로컬로 로드합니다.</p>
                            <div className="flex items-center justify-between bg-slate-950/5 border border-slate-200 rounded p-1.5 font-mono text-[10px]">
                              <span>{(SCRIPTS[asset.type] || SCRIPTS.SERVER).file}</span>
                              <span className="text-brand-accent text-[10px]">📥</span>
                            </div>
                          </div>

                          <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5 shadow-xs">
                            <span className="text-[10px] text-emerald-600 font-bold uppercase">Step 2. 대상 서버 전송</span>
                            <p className="text-gray-500 font-medium">SCP 프로토콜을 이용해 전송합니다.</p>
                            <div className="flex items-center justify-between bg-slate-950 text-emerald-400 rounded p-1.5 font-mono text-[10px] relative">
                              <span className="truncate pr-4">{(SCRIPTS[asset.type] || SCRIPTS.SERVER).scp(asset.address)}</span>
                              <button
                                onClick={() => { navigator.clipboard.writeText((SCRIPTS[asset.type] || SCRIPTS.SERVER).scp(asset.address)); setCopiedCmd('scp'); setTimeout(() => setCopiedCmd(null), 2000); }}
                                className="text-slate-400 hover:text-white shrink-0"
                              >
                                {copiedCmd === 'scp' ? '✓' : '📋'}
                              </button>
                            </div>
                          </div>

                          <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5 shadow-xs">
                            <span className="text-[10px] text-indigo-600 font-bold uppercase">Step 3. 로컬 쉘 가동</span>
                            <p className="text-gray-500 font-medium">관리자 권한으로 자가 진단을 구동합니다.</p>
                            <div className="flex items-center justify-between bg-slate-950 text-indigo-300 rounded p-1.5 font-mono text-[10px] relative">
                              <span className="truncate pr-4">{(SCRIPTS[asset.type] || SCRIPTS.SERVER).cmd}</span>
                              <button
                                onClick={() => { navigator.clipboard.writeText((SCRIPTS[asset.type] || SCRIPTS.SERVER).cmd); setCopiedCmd('cmd'); setTimeout(() => setCopiedCmd(null), 2000); }}
                                className="text-slate-400 hover:text-white shrink-0"
                              >
                                {copiedCmd === 'cmd' ? '✓' : '📋'}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 bg-blue-50/60 border border-blue-100 rounded-lg p-3 text-blue-800">
                          <span className="text-blue-500 shrink-0">ℹ️</span>
                          <p className="text-[11px] leading-relaxed">
                            스크립트 점검 완료 후 생성되는 <strong>{(SCRIPTS[asset.type] || SCRIPTS.SERVER).output}</strong> JSON 파일을 <strong>서버 진단 결과 업로드</strong>에 사용하십시오.
                          </p>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </>
        ) : (
          <Card className="text-center py-12">
            <p className="text-text-secondary">등록된 자산이 없습니다. 위에 있는 '+ 자산 등록' 버튼을 클릭하여 첫 번째 자산을 추가해주세요.</p>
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
                    placeholder="예: WebServer-01"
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
                    placeholder="예: 192.168.1.100"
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
                      placeholder="예: Ubuntu 22.04"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">위치</label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="예: AWS Seoul"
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
                      placeholder="예: 김관리"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">책임자</label>
                    <input
                      type="text"
                      value={form.responsiblePerson}
                      onChange={(e) => setForm({ ...form, responsiblePerson: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="예: 최책임"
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
                    placeholder="예: 운영,웹서버,프로덕션"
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
      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature={paywallFeature}
        title="자산 등록 제한"
        description={`Free 플랜은 자산 1개까지 등록 가능합니다. "${paywallFeature}" 기능을 이용하려면 Pro 플랜으로 업그레이드하세요.`}
      />
      </div>
    );
  }

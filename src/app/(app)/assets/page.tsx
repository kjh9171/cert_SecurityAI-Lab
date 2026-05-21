'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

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
  const [form, setForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '' });
  const [saving, setSaving] = useState(false);

  const [filterTag, setFilterTag] = useState<string>('');

  useEffect(() => { loadAssets(); }, []);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets);
      }
    } catch { /* ignore */ }
    setLoading(false);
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

  const handleSave = async () => {
    if (!form.name || !form.address) return;
    setSaving(true);
    try {
      const method = editingAsset ? 'PATCH' : 'POST';
      const body = editingAsset ? { ...form, id: editingAsset.id } : form;
      const res = await fetch('/api/assets', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowAdd(false);
        setEditingAsset(null);
        setForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '' });
        loadAssets();
      }
    } catch { /* ignore */ }
    setSaving(false);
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
     });
   };

   const handleDelete = async (id: string) => {
     if (!confirm('정말 삭제하시겠습니까?')) return;
     try {
       const res = await fetch(`/api/assets?id=${id}`, { method: 'DELETE' });
       if (res.ok) loadAssets();
     } catch { /* ignore */ }
   };

   return (
     <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">자산 관리</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">진단 대상 자산을 등록하고 관리하세요.</p>
        </div>
        <Button variant="primary" onClick={() => { setShowAdd(true); setEditingAsset(null); setForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '' }); }}>
          + 자산 등록
        </Button>
      </div>

      {loading ? (
         <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
       ) : filteredAssets.length > 0 ? (
         <>
           {/* Tag Filter */}
           <div className="mb-6 flex flex-wrap gap-2">
             <span className="text-sm font-medium text-neutral-textSecondary">태그 필터:</span>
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
                            <h3 className="font-bold text-neutral-textPrimary">{asset.name}</h3>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${tc.bg} ${tc.text} ${tc.border}`}>
                              {TYPE_LABELS[asset.type] || asset.type}
                            </span>
                            <Badge level={asset.status === 'active' ? 'low' : 'neutral'}>
                              {asset.status === 'active' ? '활성' : asset.status === 'inactive' ? '비활성' : '폐기'}
                            </Badge>
                          </div>
                          <p className="text-xs text-neutral-textSecondary mt-0.5">
                            {asset.os || 'OS 미등록'} • {asset.address}
                            {asset.location && ` • ${asset.location}`}
                          </p>
                          {asset.description && (
                            <p className="text-xs text-neutral-textSecondary mt-1 line-clamp-1">{asset.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={() => handleEdit(asset)}>
                          수정
                        </Button>
                        <Button variant="outline" className="text-xs py-1.5 h-auto text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(asset.id)}>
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
          <Card className="text-center py-12">
            <p className="text-neutral-textSecondary">등록된 자산이 없습니다. 위에 있는 '+ 자산 등록' 버튼을 클릭하여 첫 번째 자산을 추가해주세요.</p>
          </Card>
        )}
       </div>
     );
}

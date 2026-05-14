'use client';
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Check, Loader2, Save, ChevronDown, ChevronRight } from 'lucide-react';

interface Category {
  id: string; name: string; description: string | null; order: number; _count?: { items: number };
}

interface ControlItem {
  id: string; categoryId: string; name: string; standard: string | null;
  description: string | null; order: number; isActive: boolean;
  category?: { name: string };
}

export default function AdminControlsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<ControlItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [showAddCat, setShowAddCat] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editItem, setEditItem] = useState<ControlItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemStd, setItemStd] = useState('');
  const [itemCat, setItemCat] = useState('');
  const [showAddItem, setShowAddItem] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [catRes, itemRes] = await Promise.all([
        fetch('/api/admin/controls/categories'),
        fetch('/api/admin/controls/items'),
      ]);
      if (catRes.ok) setCategories(await catRes.json());
      if (itemRes.ok) setItems(await itemRes.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const saveCategory = async () => {
    if (!catName) return;
    try {
      if (editCat) {
        await fetch(`/api/admin/controls/categories/${editCat.id}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
      } else {
        await fetch('/api/admin/controls/categories', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
      }
      setEditCat(null); setShowAddCat(false); setCatName(''); setCatDesc(''); fetchData();
    } catch { }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('이 카테고리와 하위 통제항목이 모두 삭제됩니다. 계속하시겠습니까?')) return;
    await fetch(`/api/admin/controls/categories/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const saveItem = async () => {
    if (!itemName) return;
    try {
      if (editItem) {
        await fetch(`/api/admin/controls/items/${editItem.id}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: itemName, standard: itemStd, categoryId: itemCat }),
        });
      } else {
        await fetch('/api/admin/controls/items', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: itemName, standard: itemStd, categoryId: itemCat }),
        });
      }
      setEditItem(null); setItemName(''); setItemStd(''); setItemCat(''); setShowAddItem(false); fetchData();
    } catch { }
  };

  const deleteItem = async (id: string) => {
    if (!confirm('이 통제항목을 삭제하시겠습니까?')) return;
    await fetch(`/api/admin/controls/items/${id}`, { method: 'DELETE' });
    fetchData();
  };

  if (loading) return <div className="space-y-6"><div className="h-8 w-48 animate-pulse rounded bg-slate-800" /><div className="h-96 animate-pulse rounded-xl bg-slate-800" /></div>;

  const catItems = (catId: string) => items.filter(i => i.categoryId === catId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">통제항목 관리</h1>
          <p className="mt-1 text-slate-400">ISMS-P 통제항목을 추가/수정/삭제합니다</p>
        </div>
        <button onClick={() => { setShowAddCat(true); setCatName(''); setCatDesc(''); }}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
          <Plus className="h-4 w-4" /> 카테고리 추가
        </button>
      </div>

      <div className="grid gap-4">
        {categories.map(cat => (
          <div key={cat.id} className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
            <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-800/20"
              onClick={() => setExpandedCat(expandedCat === cat.id ? null : cat.id)}>
              <div className="flex items-center gap-3">
                {expandedCat === cat.id ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
                <div>
                  <span className="font-medium text-white">{cat.name}</span>
                  <span className="ml-2 text-xs text-slate-500">({cat._count?.items || catItems(cat.id).length}개 항목)</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={(e) => { e.stopPropagation(); setEditCat(cat); setCatName(cat.name); setCatDesc(cat.description || ''); }}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-cyan-400"><Pencil className="h-4 w-4" /></button>
                <button onClick={(e) => { e.stopPropagation(); deleteCategory(cat.id); }}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
                <button onClick={(e) => { e.stopPropagation(); setShowAddItem(true); setItemCat(cat.id); setItemName(''); setItemStd(''); }}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-green-400"><Plus className="h-4 w-4" /></button>
              </div>
            </div>
            {expandedCat === cat.id && (
              <div className="border-t border-slate-800">
                {catItems(cat.id).length === 0 ? (
                  <div className="p-4 text-center text-sm text-slate-500">통제항목이 없습니다. 항목을 추가하세요.</div>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-800/30">
                        <th className="px-4 py-2 text-left text-xs text-slate-400">항목명</th>
                        <th className="px-4 py-2 text-left text-xs text-slate-400">기준</th>
                        <th className="px-4 py-2 text-right text-xs text-slate-400">작업</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {catItems(cat.id).map(item => (
                        <tr key={item.id} className="hover:bg-slate-800/10">
                          <td className="px-4 py-3 text-sm text-white">{item.name}</td>
                          <td className="px-4 py-3 text-sm text-slate-400">{item.standard || '-'}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => { setEditItem(item); setItemName(item.name); setItemStd(item.standard || ''); setItemCat(item.categoryId); }}
                                className="rounded-lg p-1.5 text-slate-400 hover:text-cyan-400"><Pencil className="h-3.5 w-3.5" /></button>
                              <button onClick={() => deleteItem(item.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Category Edit/Add Modal */}
      {(editCat !== null || showAddCat) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => { setEditCat(null); setShowAddCat(false); }}>
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white mb-4">{editCat ? '카테고리 수정' : '카테고리 추가'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">카테고리명</label>
                <input value={catName} onChange={e => setCatName(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">설명</label>
                <input value={catDesc} onChange={e => setCatDesc(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setEditCat(null); setShowAddCat(false); }} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400">취소</button>
              <button onClick={saveCategory} className="rounded-lg bg-cyan-600 px-4 py-2 text-sm text-white hover:bg-cyan-500">저장</button>
            </div>
          </div>
        </div>
      )}

      {/* Item Add/Edit Modal */}
      {(showAddItem || editItem) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => { setShowAddItem(false); setEditItem(null); }}>
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white mb-4">{editItem ? '통제항목 수정' : '통제항목 추가'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                <select value={itemCat} onChange={e => setItemCat(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">항목명</label>
                <input value={itemName} onChange={e => setItemName(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">기준 (예: ISMS-P 2.1.1)</label>
                <input value={itemStd} onChange={e => setItemStd(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setShowAddItem(false); setEditItem(null); }} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400">취소</button>
              <button onClick={saveItem} className="rounded-lg bg-cyan-600 px-4 py-2 text-sm text-white hover:bg-cyan-500">저장</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

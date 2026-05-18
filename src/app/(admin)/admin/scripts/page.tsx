'use client';

import { useState, useEffect } from 'react';
import ScriptChecklistCard from '@/components/scripts/ScriptChecklistCard';
import ScriptVersionModal from '@/components/scripts/ScriptVersionModal';
import { Loader2 } from 'lucide-react';

export default function ScriptsPage() {
  const [checklists, setChecklists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showVersionModal, setShowVersionModal] = useState<{ checklistId: string; checklist?: any } | null>(null);

  useEffect(() => {
    fetchScripts();
  }, []);

  const fetchScripts = async () => {
    try {
      const res = await fetch('/api/admin/scripts');
      if (res.ok) {
        const data = await res.json();
        setChecklists(data.scripts || data || []);
      }
    } catch (err) {
      console.error('Failed to fetch scripts:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredChecklists = checklists.filter(
    (checklist) => checklist.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   checklist.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleVersionClick = (checklistId: string, checklist: any) => {
    setShowVersionModal({ checklistId, checklist });
  };

  const handleDeleteChecklist = async (checklistId: string) => {
    try {
      const res = await fetch(`/api/admin/scripts/${checklistId}`, { method: 'DELETE' });
      if (res.ok) {
        setChecklists(prev => prev.filter(c => c.id !== checklistId));
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">스크립트 목록을 불러오는 중...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">스크립트 관리</h2>
        <button
          onClick={() => alert('새 체크리스트 생성')}
          className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          체크리스트 생성
        </button>
      </div>

      <div className="relative">
        <input
          type="text"
          placeholder="스크립트명 또는 설명으로 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-600 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredChecklists.map((checklist: any) => (
          <ScriptChecklistCard
            key={checklist.id}
            checklist={checklist}
            onVersionClick={handleVersionClick}
            onDelete={handleDeleteChecklist}
          />
        ))}
      </div>

      {filteredChecklists.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">
          {searchTerm ? '검색 결과가 없습니다' : '등록된 스크립트가 없습니다'}
        </div>
      )}

      {showVersionModal && (
        <ScriptVersionModal
          checklistId={showVersionModal.checklistId}
          onClose={() => setShowVersionModal(null)}
        />
      )}
    </div>
  );
}

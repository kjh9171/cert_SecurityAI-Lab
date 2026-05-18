'use client';

import { useState } from 'react';
import ScriptChecklistCard from '@/components/scripts/ScriptChecklistCard';
import ScriptVersionModal from '@/components/scripts/ScriptVersionModal';
import { MOCK_AUDIT_CHECKLISTS } from '@/data/mock-data';

export default function ScriptsPage() {
  const [checklists, setChecklists] = useState(MOCK_AUDIT_CHECKLISTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [showVersionModal, setShowVersionModal] = useState<{ checklistId: string; checklist?: any } | null>(null);

  // 필터링된 스크립트 목록
  const filteredChecklists = checklists.filter(
    (checklist) => checklist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   checklist.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleVersionClick = (checklistId: string, checklist: any) => {
    setShowVersionModal({ checklistId, checklist });
  };

  const handleDeleteChecklist = (checklistId: string) => {
    setChecklists(prev => prev.filter(c => c.id !== checklistId));
    alert('체크리스트가 삭제되었습니다.');
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">스크립트 관리</h2>
        <button 
          onClick={() => alert('새 체크리스트 생성 모달 (Mock)')}
          className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          체크리스트 생성
        </button>
      </div>

      {/* 검색 */}
      <div className="relative">
        <input 
          type="text"
          placeholder="스크립트명 또는 설명으로 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-600 focus:outline-none"
        />
      </div>

      {/* 체크리스트 목록 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredChecklists.map((checklist) => (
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
          검색 결과가 없습니다
        </div>
      )}

      {/* 버전 히스토리 모달 */}
      {showVersionModal && (
        <ScriptVersionModal
          checklistId={showVersionModal.checklistId}
          onClose={() => setShowVersionModal(null)}
        />
      )}
    </div>
  );
}

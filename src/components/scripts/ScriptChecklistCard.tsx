'use client';

import { History, Edit, Trash2 } from 'lucide-react';

interface ScriptChecklistCardProps {
  checklist: any;
  onVersionClick: (id: string, c: any) => void;
  onDelete: (id: string) => void;
}

export default function ScriptChecklistCard({ checklist, onVersionClick, onDelete }: ScriptChecklistCardProps) {
  return (
    <div className={`rounded-xl border bg-slate-900/50 p-5 transition-all hover:border-cyan-500 ${!checklist.isActive ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.7-3.7a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0L16 4.6"/>
              <path d="M9 11H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h3"/>
              <path d="M3 18h18"/>
              <path d="M16.4 7.6l2.3 2.3a1 1 0 0 1 0 1.4l-8.6 8.6"/>
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-white">{checklist.name}</h3>
            <p className="text-xs text-slate-500">{checklist.description || ''}</p>
          </div>
        </div>
        <span 
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${checklist.category === 'SERVER_UNIX' ? 'bg-emerald-900/30 text-emerald-400' : checklist.category === 'SERVER_WINDOWS' ? 'bg-blue-900/30 text-blue-400' : 'bg-amber-900/30 text-amber-400'}`}
        >
          {checklist.category === 'SERVER_UNIX' ? 'UNIX 서버' : checklist.category === 'SERVER_WINDOWS' ? 'Windows 서버' : '네트워크 장비'}
        </span>
      </div>

      <p className="text-sm text-slate-400 mb-4 line-clamp-2">{checklist.description}</p>

      {/* 체크리스트 미리보기 */}
      <div className="mb-4">
        <div className="text-xs font-medium text-slate-500 mb-2">체크리스트 항목</div>
        <div className="space-y-1.5">
          {(checklist.checklistItems || []).map((item: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between text-xs">
              <span className="text-slate-300">{item.category}</span>
              <span className="text-slate-500">({item.checks.length}개)</span>
            </div>
          ))}
        </div>
      </div>

      {/* 버전 정보 */}
      <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
        <span className="flex items-center gap-1"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 7h-4"/><path d="M20 3h-6"/><path d="M16 20h-8"/><path d="M20 15h-4"/><path d="M20 11h-6"/></svg> {checklist.osType}</span>
        <span className="text-cyan-400">최신</span>
      </div>

      {/* 액션 버튼 */}
      <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
        <button 
          onClick={() => onVersionClick(checklist.id, checklist)}
          className="flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium bg-cyan-900/30 text-cyan-400 hover:bg-cyan-900/50 transition-colors"
        >
          <History className="h-4 w-4" /> 버전 히스토리
        </button>
        <button 
          onClick={() => alert('편집 모달 (Mock)')}
          className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button 
          onClick={() => onDelete(checklist.id)}
          className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

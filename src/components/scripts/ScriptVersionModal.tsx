'use client';

import { RefreshCw } from 'lucide-react';

interface ScriptVersionModalProps {
  checklistId: string;
  onClose: () => void;
}

export default function ScriptVersionModal({ checklistId, onClose }: ScriptVersionModalProps) {
  // Mock 버전 히스토리 데이터
  const versions = [
    { id: `ver_${checklistId}_001`, version: '2.3.0', changeNote: '최신 KISA 가이드 반영 및 체크리스트 추가', createdAt: '2026-05-18' },
    { id: `ver_${checklistId}_002`, version: '2.2.1', changeNote: '기본 기능 개선', createdAt: '2026-05-10' },
  ];

  const handleRollback = (version: any) => {
    alert(`버전 ${version.version} 으로 복구 (Mock)`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">버전 히스토리</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">닫기</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {versions.map((v) => (
            <div key={v.id} className="rounded-lg border border-slate-800 bg-slate-900 p-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold text-cyan-400">Version {v.version}</span>
                  <span className="text-xs text-slate-500">{new Date(v.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-slate-300">{v.changeNote || '변경사항 없음'}</p>
              </div>
              <button 
                onClick={() => handleRollback(v)}
                className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:text-white hover:border-cyan-500 transition-colors"
              >
                <RefreshCw className="h-3 w-3" /> 이 버전으로 복구
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

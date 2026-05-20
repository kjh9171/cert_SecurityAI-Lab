import { useEffect, useCallback } from 'react';

interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  action: () => void;
  description: string;
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    for (const shortcut of shortcuts) {
      const ctrlMatch = shortcut.ctrl ? (e.ctrlKey || e.metaKey) : !e.ctrlKey && !e.metaKey;
      const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
      
      if (e.key.toLowerCase() === shortcut.key.toLowerCase() && ctrlMatch && shiftMatch) {
        e.preventDefault();
        shortcut.action();
        return;
      }
    }
  }, [shortcuts]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export function KeyboardShortcutsHelp() {
  const shortcuts = [
    { key: '1-8', description: '메뉴 이동' },
    { key: 'g d', description: '대시보드' },
    { key: 'g a', description: '자산' },
    { key: 'g s', description: '서버 진단' },
    { key: 'g o', description: '운영명세서' },
    { key: 'g g', description: '갭 분석' },
    { key: 'g r', description: '보고서' },
    { key: '?', description: '단축키 도움말' },
    { key: 'Esc', description: '모달 닫기' },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-slate-800 text-white p-4 rounded-xl shadow-xl text-sm">
        <h4 className="font-bold mb-2">键盘快捷键</h4>
        <ul className="space-y-1 text-slate-300">
          {shortcuts.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <kbd className="px-1.5 py-0.5 bg-slate-700 rounded text-xs font-mono">{s.key}</kbd>
              <span>{s.description}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
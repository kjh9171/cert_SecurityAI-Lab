'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, CornerDownLeft, Search, type LucideIcon } from 'lucide-react';
import { NAV_GROUPS } from './navigation';

const RECENT_KEY = 'cert:recent-pages';
const RECENT_LIMIT = 5;

interface Entry {
  name: string;
  href: string;
  icon: LucideIcon;
  group: string;
  keywords: string[];
}

const ENTRIES: Entry[] = NAV_GROUPS.flatMap((g) => {
  const parents = g.items.map((i) => ({
    name: i.name,
    href: i.href,
    icon: i.icon,
    group: g.label,
    keywords: i.keywords ?? [],
  }));
  const children = g.items.flatMap((i) =>
    (i.children ?? []).map((c) => ({
      name: c.name,
      href: c.href,
      icon: c.icon ?? i.icon,
      group: g.label,
      keywords: [...(i.keywords ?? []), c.name],
    })),
  );
  return [...parents, ...children];
});

function normalize(s: string) {
  return s.toLowerCase().replace(/\s+/g, '');
}

function filterEntries(query: string): Entry[] {
  const q = normalize(query);
  if (!q) return ENTRIES;
  return ENTRIES.filter((e) => {
    const haystack = normalize(`${e.name} ${e.group} ${e.keywords.join(' ')} ${e.href}`);
    return haystack.includes(q);
  });
}

function readRecent(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function pushRecent(href: string) {
  if (typeof window === 'undefined') return;
  try {
    const next = [href, ...readRecent().filter((h) => h !== href)].slice(0, RECENT_LIMIT);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * ⌘K 전역 검색/명령 팔레트. 메뉴를 검색해 바로 이동할 수 있습니다.
 */
export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentTick, setRecentTick] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => filterEntries(query), [query]);
  const recentEntries = useMemo(
    () =>
      query
        ? []
        : readRecent()
            .map((href) => ENTRIES.find((e) => e.href === href))
            .filter((e): e is Entry => !!e),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, isOpen, recentTick],
  );
  const recentCount = useMemo(
    () => (query ? 0 : readRecent().length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, isOpen, recentTick],
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      // 포커스는 렌더 이후에
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const flatList = useMemo(() => {
    const list: Array<{ type: 'recent' | 'result'; entry: Entry }> = [];
    if (recentEntries.length > 0) {
      recentEntries.forEach((entry) => list.push({ type: 'recent', entry }));
    }
    results.forEach((entry) => list.push({ type: 'result', entry }));
    return list;
  }, [recentEntries, results]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  const go = (href: string) => {
    pushRecent(href);
    onClose();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flatList.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatList[activeIndex];
      if (target) go(target.entry.href);
    }
  };

  let renderedIndex = -1;

  const renderRow = (row: { type: 'recent' | 'result'; entry: Entry }, groupLabel?: string) => {
    renderedIndex += 1;
    const index = renderedIndex;
    const Icon = row.entry.icon;
    const isActive = index === activeIndex;

    return (
      <div
        key={`${row.type}-${row.entry.href}`}
        data-index={index}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => go(row.entry.href)}
        onMouseMove={() => setActiveIndex(index)}
        className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
          isActive ? 'bg-cyan-500/10 text-white' : 'text-slate-300'
        }`}
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
            isActive
              ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
              : 'border-line bg-[#0D1321] text-slate-400'
          }`}
        >
          {row.type === 'recent' ? <Clock className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{row.entry.name}</span>
          {groupLabel && <span className="block text-[10px] text-slate-500">{groupLabel}</span>}
        </span>
        {isActive && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-line-strong bg-[#0B101C] shadow-popover animate-scale-in">
        {/* 입력 */}
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-slate-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="메뉴, 기능 검색..."
            className="w-full bg-transparent py-4 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="shrink-0 rounded border border-slate-700 bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
            ESC
          </kbd>
        </div>

        {/* 결과 */}
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
          {recentEntries.length > 0 && (
            <div className="mb-1">
              <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                최근 방문
              </p>
              {recentEntries.map((entry) => renderRow({ type: 'recent', entry }))}
            </div>
          )}

          {results.length > 0 ? (
            <div>
              <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                메뉴
              </p>
              {results.map((entry) => renderRow({ type: 'result', entry }, entry.group))}
            </div>
          ) : (
            <div className="px-3 py-10 text-center">
              <p className="text-sm text-slate-400">
                <span className="font-semibold text-white">&apos;{query}&apos;</span>에 해당하는 메뉴가 없습니다
              </p>
              <p className="mt-1 text-xs text-slate-500">다른 키워드로 검색해 보세요.</p>
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[10px] text-slate-500">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-slate-700 bg-slate-800/60 px-1 py-0.5 font-mono">↑↓</kbd>
            이동
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-slate-700 bg-slate-800/60 px-1 py-0.5 font-mono">Enter</kbd>
            이동
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-slate-700 bg-slate-800/60 px-1 py-0.5 font-mono">Esc</kbd>
            닫기
          </span>
          {recentCount > 0 && (
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem(RECENT_KEY);
                setRecentTick((t) => t + 1);
              }}
              className="ml-auto hover:text-white transition-colors"
            >
              최근 기록 지우기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

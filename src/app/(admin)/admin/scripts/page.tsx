'use client';

import { useEffect, useState } from 'react';
import { Search, Plus, Play, Pause, Edit, Trash2, Code, Terminal, AlertTriangle } from 'lucide-react';

interface Script {
  id: string;
  name: string;
  description: string;
  category: 'UNIX' | 'NETWORK' | 'DATABASE' | 'WEB' | 'SYSTEM';
  osType: 'LINUX' | 'AIX' | 'HP-UX' | 'SOLARIS' | 'ALL';
  content: string;
  isActive: boolean;
  vulnerabilityCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function ScriptsPage() {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingScript, setEditingScript] = useState<Script | null>(null);

  useEffect(() => {
    fetchScripts();
  }, []);

  const fetchScripts = async () => {
    try {
      const res = await fetch('/api/admin/scripts');
      if (res.ok) {
        const data = await res.json();
        setScripts(data);
      } else {
        setScripts(mockScripts);
      }
    } catch (err) {
      console.error('Failed to fetch scripts:', err);
      setScripts(mockScripts);
    } finally {
      setLoading(false);
    }
  };

  const filteredScripts = scripts.filter(script => {
    const matchesSearch = script.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      script.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || script.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleToggleActive = async (scriptId: string) => {
    setScripts(scripts.map(s => 
      s.id === scriptId ? { ...s, isActive: !s.isActive } : s
    ));
  };

  const handleDelete = async (scriptId: string) => {
    if (!confirm('이 스크립트를 삭제하시겠습니까?')) return;
    setScripts(scripts.filter(s => s.id !== scriptId));
  };

  const handleSaveScript = (script: Partial<Script>) => {
    if (editingScript) {
      setScripts(scripts.map(s => 
        s.id === editingScript.id ? { ...s, ...script } : s
      ));
    } else {
      const newScript: Script = {
        id: Date.now().toString(),
        name: script.name || '',
        description: script.description || '',
        category: script.category || 'UNIX',
        osType: script.osType || 'LINUX',
        content: script.content || '',
        isActive: true,
        vulnerabilityCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setScripts([...scripts, newScript]);
    }
    setShowModal(false);
    setEditingScript(null);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'UNIX': return 'bg-cyan-900/30 text-cyan-400';
      case 'NETWORK': return 'bg-blue-900/30 text-blue-400';
      case 'DATABASE': return 'bg-purple-900/30 text-purple-400';
      case 'WEB': return 'bg-yellow-900/30 text-yellow-400';
      case 'SYSTEM': return 'bg-green-900/30 text-green-400';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const getOsTypeLabel = (osType: string) => {
    switch (osType) {
      case 'LINUX': return 'Linux';
      case 'AIX': return 'AIX';
      case 'HP-UX': return 'HP-UX';
      case 'SOLARIS': return 'Solaris';
      case 'ALL': return '전체';
      default: return osType;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">스크립트 관리</h1>
          <p className="mt-1 text-slate-400">보안 진단 스크립트를 관리합니다</p>
        </div>
        <button
          onClick={() => {
            setEditingScript(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
        >
          <Plus className="h-4 w-4" />
          새 스크립트 추가
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="스크립트 이름 또는 설명 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 카테고리</option>
          <option value="UNIX">UNIX</option>
          <option value="NETWORK">Network</option>
          <option value="DATABASE">Database</option>
          <option value="WEB">Web</option>
          <option value="SYSTEM">System</option>
        </select>
      </div>

      {/* Scripts Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredScripts.map((script) => (
          <div
            key={script.id}
            className={`rounded-xl border bg-slate-900/50 p-5 transition-all hover:border-cyan-500 ${
              !script.isActive ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800">
                  <Code className="h-5 w-5 text-cyan-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{script.name}</h3>
                  <p className="text-xs text-slate-500">{script.osType}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getCategoryColor(script.category)}`}>
                  {script.category}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-400 mb-4 line-clamp-2">{script.description}</p>

            <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
              <span className="flex items-center gap-1">
                <Terminal className="h-3 w-3" />
                {getOsTypeLabel(script.osType)}
              </span>
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {script.vulnerabilityCount}개 취약점
              </span>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => handleToggleActive(script.id)}
                className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${
                  script.isActive
                    ? 'bg-yellow-900/30 text-yellow-400 hover:bg-yellow-900/50'
                    : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                }`}
              >
                {script.isActive ? <><Pause className="h-4 w-4" /> 비활성화</> :
                 <><Play className="h-4 w-4" /> 활성화</>}
              </button>
              <button
                onClick={() => {
                  setEditingScript(script);
                  setShowModal(true);
                }}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white hover:bg-slate-700"
              >
                <Edit className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleDelete(script.id)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredScripts.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">
          검색 결과가 없습니다
        </div>
      )}

      {/* Script Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="mb-4 text-xl font-bold text-white">
              {editingScript ? '스크립트 편집' : '새 스크립트 추가'}
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">스크립트 이름</label>
                  <input
                    type="text"
                    defaultValue={editingScript?.name}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="스크립트 이름"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                  <select
                    defaultValue={editingScript?.category || 'UNIX'}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="UNIX">UNIX</option>
                    <option value="NETWORK">Network</option>
                    <option value="DATABASE">Database</option>
                    <option value="WEB">Web</option>
                    <option value="SYSTEM">System</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1">설명</label>
                <input
                  type="text"
                  defaultValue={editingScript?.description}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  placeholder="스크립트 설명"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1">대상 OS</label>
                <select
                  defaultValue={editingScript?.osType || 'LINUX'}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="LINUX">Linux</option>
                  <option value="AIX">AIX</option>
                  <option value="HP-UX">HP-UX</option>
                  <option value="SOLARIS">Solaris</option>
                  <option value="ALL">전체</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1">스크립트 내용</label>
                <textarea
                  defaultValue={editingScript?.content}
                  rows={10}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white font-mono focus:border-cyan-500 focus:outline-none"
                  placeholder="#!/bin/bash&#10;# 보안 진단 스크립트..."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingScript(null);
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white"
              >
                취소
              </button>
              <button
                onClick={() => {
                  handleSaveScript({
                    name: 'New Script',
                    description: 'Description',
                    category: 'UNIX',
                    osType: 'LINUX',
                    content: '#!/bin/bash',
                  });
                }}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const mockScripts: Script[] = [
  {
    id: '1',
    name: 'Linux 사용자 계정 검사',
    description: 'Linux 시스템의 사용자 계정 및 비밀번호 정책 检查',
    category: 'UNIX',
    osType: 'LINUX',
    content: '#!/bin/bash\n# Linux 사용자 계정 검사 스크립트',
    isActive: true,
    vulnerabilityCount: 15,
    createdAt: '2025-01-10',
    updatedAt: '2026-03-15',
  },
  {
    id: '2',
    name: 'AIX 네트워크 설정 检查',
    description: 'AIX 시스템의 네트워크 설정 및 방화벽 상태 检查',
    category: 'UNIX',
    osType: 'AIX',
    content: '#!/bin/sh\n# AIX 네트워크 설정 검사',
    isActive: true,
    vulnerabilityCount: 8,
    createdAt: '2025-02-20',
    updatedAt: '2026-04-10',
  },
  {
    id: '3',
    name: 'HP-UX 서비스 상태 检查',
    description: 'HP-UX 실행 중인 서비스 및 프로세스 检查',
    category: 'UNIX',
    osType: 'HP-UX',
    content: '#!/bin/sh\n# HP-UX 서비스 검사',
    isActive: false,
    vulnerabilityCount: 12,
    createdAt: '2025-03-05',
    updatedAt: '2026-02-28',
  },
];
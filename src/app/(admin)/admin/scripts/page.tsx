'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Play, Pause, Edit, Trash2, Code, Terminal, AlertTriangle, Loader2, History, Check, RefreshCw } from 'lucide-react';

interface Script {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  osType: string | null;
  content: string;
  isActive: boolean;
  vulnerabilityCount: number;
  versionCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ScriptVersion {
  id: string;
  version: number;
  content: string;
  changeNote: string | null;
  createdBy: string | null;
  createdAt: string;
}

const CATEGORY_OPTIONS = [
  { value: 'SERVER_UNIX', label: 'Unix 서버' },
  { value: 'SERVER_WINDOWS', label: 'Windows 서버' },
  { value: 'WORKSTATION', label: 'PC/워크스테이션' },
  { value: 'NETWORK_DEVICE', label: '네트워크 장비' },
  { value: 'SECURITY_DEVICE', label: '보안장비' },
  { value: 'CLOUD_AWS', label: 'AWS' },
  { value: 'CLOUD_AZURE', label: 'Azure' },
  { value: 'CLOUD_GCP', label: 'GCP' },
];

const OS_OPTIONS = [
  { value: 'LINUX', label: 'Linux' },
  { value: 'RHEL', label: 'RHEL' },
  { value: 'UBUNTU', label: 'Ubuntu' },
  { value: 'CENTOS', label: 'CentOS' },
  { value: 'AIX', label: 'AIX' },
  { value: 'HP_UX', label: 'HP-UX' },
  { value: 'SOLARIS', label: 'Solaris' },
  { value: 'WINDOWS_SERVER_2022', label: 'Windows Server 2022' },
  { value: 'WINDOWS_SERVER_2019', label: 'Windows Server 2019' },
  { value: 'WINDOWS_SERVER_2016', label: 'Windows Server 2016' },
  { value: 'CISCO_IOS', label: 'Cisco IOS' },
  { value: 'FORTIGATE', label: 'FortiGate' },
];

const getCategoryLabel = (cat: string | null) => {
  return CATEGORY_OPTIONS.find(o => o.value === cat)?.label || cat || '기타';
};

const getCategoryColor = (category: string | null) => {
  const map: Record<string, string> = {
    SERVER_UNIX: 'bg-cyan-900/30 text-cyan-400',
    SERVER_WINDOWS: 'bg-blue-900/30 text-blue-400',
    WORKSTATION: 'bg-green-900/30 text-green-400',
    NETWORK_DEVICE: 'bg-purple-900/30 text-purple-400',
    SECURITY_DEVICE: 'bg-red-900/30 text-red-400',
    CLOUD_AWS: 'bg-yellow-900/30 text-yellow-400',
    CLOUD_AZURE: 'bg-orange-900/30 text-orange-400',
    CLOUD_GCP: 'bg-indigo-900/30 text-indigo-400',
  };
  return map[category || ''] || 'bg-slate-700 text-slate-300';
};

export default function ScriptsPage() {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingScript, setEditingScript] = useState<Script | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'SERVER_UNIX',
    osType: 'LINUX',
    content: '',
    changeNote: '업데이트',
  });

  const [versions, setVersions] = useState<ScriptVersion[]>([]);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [selectedScriptForVersion, setSelectedScriptForVersion] = useState<Script | null>(null);
  const [fetchingVersions, setFetchingVersions] = useState(false);

  useEffect(() => { fetchScripts(); }, []);

  const fetchScripts = async () => {
    try {
      const res = await fetch('/api/admin/scripts');
      if (res.ok) {
        const data = await res.json();
        setScripts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch scripts:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingScript(null);
    setForm({ name: '', description: '', category: 'SERVER_UNIX', osType: 'LINUX', content: '', changeNote: '최초 등록' });
    setShowModal(true);
  };

  const openEdit = (script: Script) => {
    setEditingScript(script);
    setForm({
      name: script.name,
      description: script.description || '',
      category: script.category || 'SERVER_UNIX',
      osType: script.osType || 'LINUX',
      content: script.content,
      changeNote: '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.content) return;
    setSaving(true);
    try {
      if (editingScript) {
        const res = await fetch(`/api/admin/scripts/${editingScript.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        if (res.ok) await fetchScripts();
      } else {
        const res = await fetch('/api/admin/scripts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        if (res.ok) await fetchScripts();
      }
      setShowModal(false);
    } catch (err) {
      console.error('Failed to save script:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (scriptId: string) => {
    if (!confirm('이 스크립트를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}`, { method: 'DELETE' });
      if (res.ok) setScripts(prev => prev.filter(s => s.id !== scriptId));
    } catch (err) {
      console.error('Failed to delete script:', err);
    }
  };

  const handleToggleActive = async (scriptId: string, current: boolean) => {
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !current }),
      });
      if (res.ok) {
        setScripts(prev => prev.map(s => s.id === scriptId ? { ...s, isActive: !current } : s));
      }
    } catch (err) {
      console.error('Failed to toggle script:', err);
    }
  };

  const openVersionHistory = async (script: Script) => {
    setSelectedScriptForVersion(script);
    setFetchingVersions(true);
    setShowVersionModal(true);
    try {
      const res = await fetch(`/api/admin/scripts/${script.id}/versions`);
      if (res.ok) {
        const data = await res.json();
        setVersions(data);
      }
    } catch (err) {
      console.error('Failed to fetch versions:', err);
    } finally {
      setFetchingVersions(false);
    }
  };

  const handleRollback = async (version: ScriptVersion) => {
    if (!selectedScriptForVersion || !confirm(`버전 ${version.version}으로 복구하시겠습니까?`)) return;
    try {
      const res = await fetch(`/api/admin/scripts/${selectedScriptForVersion.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: version.content,
          name: selectedScriptForVersion.name,
        }),
      });
      if (res.ok) {
        alert('복구되었습니다.');
        setShowVersionModal(false);
        await fetchScripts();
      }
    } catch (err) {
      console.error('Rollback failed:', err);
    }
  };

  const filteredScripts = scripts.filter(script => {
    const matchesSearch = script.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      script.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || script.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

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
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
          <Plus className="h-4 w-4" /> 새 스크립트 추가
        </button>
      </div>

      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" placeholder="스크립트 이름 또는 설명 검색..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 카테고리</option>
          {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredScripts.map((script) => (
          <div key={script.id} className={`rounded-xl border bg-slate-900/50 p-5 transition-all hover:border-cyan-500 ${!script.isActive ? 'opacity-60' : ''}`}>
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
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getCategoryColor(script.category)}`}>
                {getCategoryLabel(script.category)}
              </span>
            </div>
            <p className="text-sm text-slate-400 mb-4 line-clamp-2">{script.description}</p>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
              <span className="flex items-center gap-1"><Terminal className="h-3 w-3" /> {script.osType}</span>
              <span className="flex items-center gap-1"><History className="h-3 w-3" /> v{script.versionCount || 1}</span>
              <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {script.vulnerabilityCount || 0}개 취약점</span>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
              <button onClick={() => handleToggleActive(script.id, script.isActive)}
                className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${
                  script.isActive ? 'bg-yellow-900/30 text-yellow-400 hover:bg-yellow-900/50' : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                }`}>
                {script.isActive ? <><Pause className="h-4 w-4" /> 비활성화</> : <><Play className="h-4 w-4" /> 활성화</>}
              </button>
              <button onClick={() => openEdit(script)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white hover:bg-slate-700">
                <Edit className="h-4 w-4" />
              </button>
               <button onClick={() => handleDelete(script.id)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20">
                <Trash2 className="h-4 w-4" />
              </button>
              <button onClick={() => openVersionHistory(script)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-cyan-400 hover:bg-cyan-900/20" title="버전 기록">
                <History className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredScripts.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">검색 결과가 없습니다</div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="mb-4 text-xl font-bold text-white">{editingScript ? '스크립트 편집' : '새 스크립트 추가'}</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">스크립트 이름</label>
                  <input type="text" value={form.name}
                    onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none" placeholder="스크립트 이름" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                  <select value={form.category}
                    onChange={(e) => setForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
                    {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">설명</label>
                <input type="text" value={form.description}
                  onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none" placeholder="스크립트 설명" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">대상 OS</label>
                <select value={form.osType}
                  onChange={(e) => setForm(p => ({ ...p, osType: e.target.value }))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
                  {OS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">스크립트 내용</label>
                <textarea value={form.content}
                  onChange={(e) => setForm(p => ({ ...p, content: e.target.value }))} rows={10}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white font-mono focus:border-cyan-500 focus:outline-none"
                  placeholder="#!/bin/bash&#10;# 보안 진단 스크립트..." />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleSave} disabled={saving || !form.name || !form.content}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                저장
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 버전 히스토리 모달 */}
      {showVersionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">버전 히스토리: {selectedScriptForVersion?.name}</h2>
              <button onClick={() => setShowVersionModal(false)} className="text-slate-400 hover:text-white">닫기</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {fetchingVersions ? (
                <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-cyan-500" /></div>
              ) : versions.map((v) => (
                <div key={v.id} className="rounded-lg border border-slate-800 bg-slate-900 p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-cyan-400">Version {v.version}</span>
                      <span className="text-xs text-slate-500">{new Date(v.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-slate-300">{v.changeNote || '변경사항 없음'}</p>
                    <p className="text-xs text-slate-500 mt-1">작성자: {v.createdBy}</p>
                  </div>
                  <button onClick={() => handleRollback(v)} className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:text-white hover:border-cyan-500 transition-colors">
                    <RefreshCw className="h-3 w-3" /> 이 버전으로 복구
                  </button>
                </div>
              ))}
              {versions.length === 0 && !fetchingVersions && <p className="text-center text-slate-500 py-12">버전 기록이 없습니다.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

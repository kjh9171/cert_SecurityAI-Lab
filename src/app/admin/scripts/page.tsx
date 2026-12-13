'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

// ============================================================
// Types
// ============================================================
interface ScriptRecord {
  id: string; assetType: string; version: string; fileName: string;
  description?: string | null; downloaded: boolean; isActive?: boolean;
  createdAt: string; user: { name: string | null; email: string | null };
  _count?: { checkItems?: number }; itemStats?: Record<string, number>;
}

interface ScriptCheckItemRecord {
  id: string; scriptId: string; category: string; checkName: string;
  description?: string | null; command?: string | null; expectedResult?: string | null;
  severity: string; remediation?: string | null; order: number; isActive: boolean;
}

// ============================================================
// Constants
// ============================================================
const ASSET_TYPES = [
  { value: '', label: '전체' },
  { value: 'SERVER', label: '서버' },
  { value: 'NETWORK', label: '네트워크' },
  { value: 'DATABASE', label: '데이터베이스' },
  { value: 'WEB', label: '웹' },
  { value: 'CLOUD', label: '클라우드' },
  { value: 'ENDPOINT', label: '엔드포인트' },
];

const SEVERITY_STYLES: Record<string, { label: string; color: string }> = {
  critical: { label: 'Critical', color: 'border-[#dc2626]/40 bg-[#dc2626]/10 text-[#dc2626]' },
  high: { label: 'High', color: 'border-amber-500/40 bg-amber-500/10 text-amber-600' },
  medium: { label: 'Medium', color: 'border-yellow-500/30 bg-yellow-500/[0.07] text-yellow-700' },
  low: { label: 'Low', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' },
};

const FIELD_CLASS = 'border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';
const LABEL_CLASS = 'mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]';

// ============================================================
// Main Component
// ============================================================
export default function AdminScriptsPage() {
  const [scripts, setScripts] = useState<ScriptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [assetTypeFilter, setAssetTypeFilter] = useState('');
  
  // Script form state
  const [showScriptForm, setShowScriptForm] = useState(false);
  const [scriptForm, setScriptForm] = useState({ assetType: '', fileName: '', version: '', description: '' });
  const [editingScript, setEditingScript] = useState<string | null>(null);
  const [editScriptForm, setEditScriptForm] = useState({ assetType: '', fileName: '', version: '', description: '', isActive: true });
  
  // Check items state
  const [expandedScript, setExpandedScript] = useState<string | null>(null);
  const [scriptCheckItems, setScriptCheckItems] = useState<Record<string, ScriptCheckItemRecord[]>>({});
  const [loadingItems, setLoadingItems] = useState<string | null>(null);
  const [showItemForm, setShowItemForm] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 });

  useEffect(() => { loadScripts(); }, []);

  const loadScripts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=scripts');
      if (res.ok) {
        const d = await res.json();
        setScripts(d.scripts || []);
      }
    } catch (err) {
      console.error('Failed to load scripts:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredScripts = scripts.filter((s) => {
    if (assetTypeFilter && s.assetType !== assetTypeFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        s.fileName.toLowerCase().includes(query) ||
        s.description?.toLowerCase().includes(query) ||
        s.user?.name?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Script handlers
  const handleCreateScript = async () => {
    if (!scriptForm.assetType || !scriptForm.fileName) return;
    try {
      const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'createScript', ...scriptForm, version: scriptForm.version || '1.0' }) });
      if (res.ok) {
        setScriptForm({ assetType: '', fileName: '', version: '', description: '' });
        setShowScriptForm(false);
        loadScripts();
      }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleUpdateScript = async () => {
    if (!editingScript) return;
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateScript', scriptId: editingScript, ...editScriptForm }) });
      if (res.ok) { setEditingScript(null); loadScripts(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteScript = async (scriptId: string) => {
    if (!confirm('정말 이 스크립트를 삭제하시겠습니까?\n연결된 모든 점검 항목도 함께 삭제됩니다.')) return;
    try {
      const res = await fetch(`/api/admin?scriptId=${scriptId}`, { method: 'DELETE' });
      if (res.ok) { loadScripts(); if (expandedScript === scriptId) setExpandedScript(null); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  // Check item handlers
  const handleLoadCheckItems = async (scriptId: string) => {
    if (scriptCheckItems[scriptId]) return;
    setLoadingItems(scriptId);
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}/items`);
      if (res.ok) {
        const d = await res.json();
        setScriptCheckItems(prev => ({ ...prev, [scriptId]: d.items }));
      }
    } catch (error) { console.error("[SilentError]", error); }
    setLoadingItems(null);
  };

  const handleCreateCheckItem = async (scriptId: string) => {
    if (!itemForm.category || !itemForm.checkName) return;
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemForm),
      });
      if (res.ok) {
        setItemForm({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 });
        setShowItemForm(null);
        const itemsRes = await fetch(`/api/admin/scripts/${scriptId}/items`);
        if (itemsRes.ok) {
          const d = await itemsRes.json();
          setScriptCheckItems(prev => ({ ...prev, [scriptId]: d.items }));
        }
        loadScripts();
      }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteCheckItem = async (itemId: string, scriptId: string) => {
    if (!confirm('정말 이 점검 항목을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/scripts/items/${itemId}`, { method: 'DELETE' });
      if (res.ok) {
        setScriptCheckItems(prev => ({ ...prev, [scriptId]: (prev[scriptId] || []).filter(item => item.id !== itemId) }));
        loadScripts();
      }
    } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Scripts</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">스크립트 관리</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="검색..."
            className={`${FIELD_CLASS} h-9 w-48`}
          />
          <select
            value={assetTypeFilter}
            onChange={(e) => setAssetTypeFilter(e.target.value)}
            className={`${FIELD_CLASS} h-9 [&>option]:bg-white [&>option]:text-[#1a1a1a]`}
          >
            {ASSET_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <Button variant="outline" size="sm" onClick={loadScripts}>
            <svg className="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            새로고침
          </Button>
          {!showScriptForm && (
            <Button variant="primary" size="sm" onClick={() => setShowScriptForm(true)}>
              + 스크립트 추가
            </Button>
          )}
        </div>
      </div>

      {/* Script Form */}
      {showScriptForm && (
        <Card>
          <div className="space-y-3">
            <h4 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">새 진단 스크립트 추가</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>자산 유형 *</label>
                <select value={scriptForm.assetType} onChange={(e) => setScriptForm({...scriptForm, assetType: e.target.value})} className={`${FIELD_CLASS} w-full [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                  <option value="">선택하세요</option>
                  {ASSET_TYPES.filter(t => t.value).map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>스크립트 파일명 *</label>
                <input type="text" value={scriptForm.fileName} onChange={(e) => setScriptForm({...scriptForm, fileName: e.target.value})} className={`${FIELD_CLASS} w-full`} placeholder="예: linux_security_check.sh" />
              </div>
              <div>
                <label className={LABEL_CLASS}>버전</label>
                <input type="text" value={scriptForm.version} onChange={(e) => setScriptForm({...scriptForm, version: e.target.value})} className={`${FIELD_CLASS} w-full`} placeholder="예: 1.0.0" />
              </div>
              <div>
                <label className={LABEL_CLASS}>설명</label>
                <input type="text" value={scriptForm.description} onChange={(e) => setScriptForm({...scriptForm, description: e.target.value})} className={`${FIELD_CLASS} w-full`} placeholder="스크립트 설명" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={handleCreateScript}>스크립트 추가</Button>
              <Button variant="outline" size="sm" onClick={() => setShowScriptForm(false)}>취소</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Empty State */}
      {scripts.length === 0 && !showScriptForm && (
        <Card className="py-8 text-center">
          <p className="mb-3 text-[12px] text-[#888888]">등록된 스크립트가 없습니다.</p>
          <Button variant="outline" size="sm" onClick={() => setShowScriptForm(true)}>+ 첫 스크립트 추가</Button>
        </Card>
      )}

      {/* Script List */}
      {filteredScripts.map((script) => (
        <Card key={script.id}>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                onClick={() => {
                  if (expandedScript === script.id) {
                    setExpandedScript(null);
                  } else {
                    setExpandedScript(script.id);
                    handleLoadCheckItems(script.id);
                  }
                }}
                className="shrink-0 text-[#888888] transition-colors hover:text-[#10b981]"
              >
                <svg className={`h-4 w-4 transition-transform ${expandedScript === script.id ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{script.assetType}</Badge>
                  <span className="truncate text-[12px] font-medium text-[#1a1a1a]">{script.fileName}</span>
                  <span className="font-mono text-[12px] text-[#888888]">v{script.version}</span>
                  {!script.isActive && (
                    <span className="border border-[#dc2626]/30 bg-[#dc2626]/10 px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#dc2626]">비활성</span>
                  )}
                  <span className="font-mono text-[12px] text-[#888888]">
                    ({script._count?.checkItems || 0}개 항목)
                  </span>
                </div>
                {script.description && (
                  <p className="mt-1 truncate text-[12px] text-[#888888]">{script.description}</p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {editingScript === script.id ? (
                <div className="flex gap-1">
                  <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={handleUpdateScript}>저장</Button>
                  <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => setEditingScript(null)}>취소</Button>
                </div>
              ) : (
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                    onClick={() => {
                      setEditingScript(script.id);
                      setEditScriptForm({
                        assetType: script.assetType,
                        fileName: script.fileName,
                        version: script.version,
                        description: script.description || '',
                        isActive: script.isActive ?? true,
                      });
                    }}
                  >수정</Button>
                  <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDeleteScript(script.id)}>삭제</Button>
                </div>
              )}
            </div>
          </div>

          {/* Expanded Check Items */}
          {expandedScript === script.id && (
            <div className="mt-3 border-t border-[#e2e8f0] pt-3">
              <div className="mb-2 flex items-center justify-between">
                <h4 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">점검 항목 ({scriptCheckItems[script.id]?.length || 0}개)</h4>
                {!showItemForm && (
                  <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => setShowItemForm(script.id)}>+ 항목 추가</Button>
                )}
              </div>

              {/* Check Item Form */}
              {showItemForm === script.id && (
                <div className="mb-3 space-y-2 border border-[#e2e8f0] bg-[#fafafa] p-3">
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    <select value={itemForm.category} onChange={(e) => setItemForm({...itemForm, category: e.target.value})} className={`${FIELD_CLASS} px-2 py-1 text-[12px] [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                      <option value="">카테고리</option>
                      <option value="계정관리">계정관리</option>
                      <option value="서비스관리">서비스관리</option>
                      <option value="패치관리">패치관리</option>
                      <option value="로그관리">로그관리</option>
                      <option value="파일시스템">파일시스템</option>
                      <option value="네트워크">네트워크</option>
                    </select>
                    <input type="text" value={itemForm.checkName} onChange={(e) => setItemForm({...itemForm, checkName: e.target.value})} className={`${FIELD_CLASS} px-2 py-1 text-[12px]`} placeholder="점검 항목명" />
                    <select value={itemForm.severity} onChange={(e) => setItemForm({...itemForm, severity: e.target.value})} className={`${FIELD_CLASS} px-2 py-1 text-[12px] [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <input type="text" value={itemForm.command} onChange={(e) => setItemForm({...itemForm, command: e.target.value})} className={`${FIELD_CLASS} px-2 py-1 font-mono text-[12px]`} placeholder="명령어" />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleCreateCheckItem(script.id)}>항목 추가</Button>
                    <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => setShowItemForm(null)}>취소</Button>
                  </div>
                </div>
              )}

              {/* Check Items List */}
              {loadingItems === script.id ? (
                <p className="py-4 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">항목 로딩 중...</p>
              ) : scriptCheckItems[script.id] && scriptCheckItems[script.id].length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-[12px]">
                    <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                      <tr>
                        <th className="px-2 py-1.5 font-normal">카테고리</th>
                        <th className="px-2 py-1.5 font-normal">점검 항목</th>
                        <th className="px-2 py-1.5 font-normal">심각도</th>
                        <th className="hidden px-2 py-1.5 font-normal md:table-cell">명령어</th>
                        <th className="px-2 py-1.5 font-normal">관리</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(scriptCheckItems[script.id] || []).map((item) => (
                        <tr key={item.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                          <td className="px-2 py-1.5">
                            <span className="border border-[#d9dde3] px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#666666]">{item.category}</span>
                          </td>
                          <td className="px-2 py-1.5">
                            <span className="text-[#4a4a4a]">{item.checkName}</span>
                          </td>
                          <td className="px-2 py-1.5">
                            <span className={`border px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${SEVERITY_STYLES[item.severity]?.color || ''}`}>
                              {SEVERITY_STYLES[item.severity]?.label || item.severity}
                            </span>
                          </td>
                          <td className="hidden px-2 py-1.5 md:table-cell">
                            <code className="font-mono text-[#737373]">{item.command || '-'}</code>
                          </td>
                          <td className="px-2 py-1.5">
                            <Button variant="danger" size="sm" className="h-6 px-1.5 text-[12px]" onClick={() => handleDeleteCheckItem(item.id, script.id)}>삭제</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="py-4 text-center text-[12px] text-[#888888]">등록된 점검 항목이 없습니다.</p>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

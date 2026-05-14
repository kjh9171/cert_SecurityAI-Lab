'use client';

import { useEffect, useState } from 'react';
import { Loader2, History, AlertCircle, Plus, FileText, Code } from 'lucide-react';
import { fetchScriptVersions, fetchScriptErrors } from '@/lib/api';

interface ScriptVersion {
  id: string;
  version: number;
  content: string;
  changeNote: string;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
}

interface ScriptError {
  id: string;
  errorMessage: string;
  version: number | null;
  fixed: boolean;
  fixDescription: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface ScriptDetail {
  id: string;
  name: string;
  description: string;
  category: string;
  osType: string;
  content: string;
  isActive: boolean;
  vulnerabilityCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function ScriptDetailModal({ script, onClose }: { script: ScriptDetail; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'info' | 'versions' | 'errors'>('versions');
  const [versions, setVersions] = useState<ScriptVersion[]>([]);
  const [errors, setErrors] = useState<ScriptError[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateVersion, setShowCreateVersion] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [versionsData, errorsData] = await Promise.all([
          fetchScriptVersions(script.id),
          fetchScriptErrors(script.id)
        ]);
        setVersions(versionsData);
        setErrors(errorsData);
      } catch (error) {
        console.error('Failed to fetch versions/errors:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [script.id]);

  const createNewVersion = async (content: string, changeNote: string) => {
    try {
      const response = await fetch(`/api/admin/scripts/${script.id}/version`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, changeNote })
      });
      if (response.ok) {
        setShowCreateVersion(false);
        const newVersions = await fetchScriptVersions(script.id);
        setVersions(newVersions);
      }
    } catch (error) {
      console.error('Failed to create version:', error);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">{script.name}</h2>
            <p className="text-sm text-slate-400">{script.category} - {script.osType}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:text-white">
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-slate-700">
          <button
            onClick={() => setActiveTab('info')}
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === 'info' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            스크립트 정보
          </button>
          <button
            onClick={() => setActiveTab('versions')}
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === 'versions' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="inline-block h-4 w-4 mr-1" />
            버전 관리 ({versions.length})
          </button>
          <button
            onClick={() => setActiveTab('errors')}
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === 'errors' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            <AlertCircle className="inline-block h-4 w-4 mr-1" />
            에러 기록 ({errors.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'info' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">설명</label>
              <p className="text-sm text-white">{script.description}</p>
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">스크립트 내용</label>
              <pre className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white font-mono">
                {script.content}
              </pre>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>취약점 수: {script.vulnerabilityCount}</span>
              <span>상태: {script.isActive ? '활성' : '비활성'}</span>
            </div>
          </div>
        )}

        {activeTab === 'versions' && (
          <div className="space-y-4">
            <button
              onClick={() => setShowCreateVersion(true)}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
            >
              <Plus className="h-4 w-4" />
              새 버전 생성
            </button>

            {showCreateVersion && (
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                <h3 className="mb-3 text-sm font-medium text-white">새 버전 생성</h3>
                <textarea
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white font-mono focus:border-cyan-500 focus:outline-none"
                  rows={8}
                  placeholder="스크립트 내용..."
                />
                <input
                  type="text"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  placeholder="변경사항 설명"
                />
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    onClick={() => setShowCreateVersion(false)}
                    className="rounded-lg border border-slate-700 px-3 py-1 text-sm text-slate-400 hover:text-white"
                  >
                    취소
                  </button>
                  <button
                    onClick={() => createNewVersion('new content', 'test')}
                    className="rounded-lg bg-cyan-600 px-3 py-1 text-sm font-medium text-white hover:bg-cyan-500"
                  >
                    생성
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {versions.map((version) => (
                <div key={version.id} className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-medium text-white">버전 {version.version}</h4>
                      <p className="text-xs text-slate-500">{version.changeNote}</p>
                    </div>
                    {version.isActive && (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-900/30 text-green-400">
                        현재 활성
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-2">
                    생성: {new Date(version.createdAt).toLocaleString('ko-KR')}
                  </p>
                  <pre className="w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-xs text-white font-mono">
                    {version.content.substring(0, 200)}...
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'errors' && (
          <div className="space-y-3">
            {errors.map((error) => (
              <div key={error.id} className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-white">에러</h4>
                  {error.fixed ? (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-900/30 text-green-400">
                      해결됨
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-yellow-900/30 text-yellow-400">
                      미해결
                    </span>
                  )}
                </div>
                <p className="text-sm text-white mb-2">{error.errorMessage}</p>
                {error.version && (
                  <p className="text-xs text-slate-500 mb-1">버전: {error.version}</p>
                )}
                {error.fixDescription && (
                  <p className="text-xs text-green-400 mt-2">해결: {error.fixDescription}</p>
                )}
                <p className="text-xs text-slate-500">
                  발생: {new Date(error.createdAt).toLocaleString('ko-KR')}
                </p>
              </div>
            ))}
            {errors.length === 0 && (
              <div className="text-center py-8 text-slate-500">에러 기록이 없습니다</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
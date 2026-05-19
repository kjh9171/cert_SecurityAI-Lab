'use client';

import { useState, useEffect } from 'react';
import { FileCode, Plus, Save, Trash2, Terminal, Loader2 } from 'lucide-react';
import Link from 'next/link';

type Script = {
  id: string;
  name: string;
  description: string;
  osType: string;
  category: string;
  content: string;
  isActive: boolean;
  createdAt: string;
};

export default function ScriptsManagementPage() {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    osType: 'LINUX',
    category: 'SERVER_UNIX',
    content: '#!/bin/bash\n# 자산 취약점 진단 스크립트 작성\n\n'
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchScripts();
  }, []);

  const fetchScripts = async () => {
    try {
      const res = await fetch('/api/admin/scripts');
      const data = await res.json();
      if (data.success) {
        setScripts(data.scripts);
      }
    } catch (error) {
      console.error('Failed to fetch scripts', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/scripts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowForm(false);
        setFormData({
          name: '',
          description: '',
          osType: 'LINUX',
          category: 'SERVER_UNIX',
          content: '#!/bin/bash\n# 자산 취약점 진단 스크립트 작성\n\n'
        });
        fetchScripts();
      }
    } catch (error) {
      console.error('Failed to save script', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Terminal className="text-cyan-600" />
            진단 스크립트 관리
          </h1>
          <p className="mt-1 text-sm text-slate-500">자산 유형별 보안 취약점 진단 스크립트를 관리하고 배포합니다.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {showForm ? '목록으로 돌아가기' : <><Plus size={16} /> 새 스크립트 생성</>}
        </button>
      </header>

      {showForm ? (
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <h2 className="font-semibold text-slate-800">새 진단 스크립트 등록</h2>
          </div>
          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">스크립트 이름</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="예: Linux 기본 보안 진단 (U-01 ~ U-10)"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">OS / 장비 유형</label>
                  <select
                    value={formData.osType}
                    onChange={e => setFormData({...formData, osType: e.target.value})}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  >
                    <option value="LINUX">Linux (CentOS, Ubuntu)</option>
                    <option value="WINDOWS_SERVER_2019">Windows Server</option>
                    <option value="CISCO_IOS">Network (Cisco)</option>
                    <option value="AWS_CLOUD">AWS Cloud</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">설명 (선택)</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  placeholder="스크립트의 목적과 진단 항목 범위 등을 간략히 입력하세요"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex justify-between">
                  <span>스크립트 본문 내용</span>
                  <span className="text-xs text-slate-400">Bash, PowerShell, Python 등 사용 가능</span>
                </label>
                <textarea
                  required
                  rows={15}
                  value={formData.content}
                  onChange={e => setFormData({...formData, content: e.target.value})}
                  className="w-full rounded-md border border-slate-300 bg-slate-900 text-green-400 font-mono text-sm px-4 py-3 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-70"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  저장 및 배포
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : (
        <section className="bg-white rounded-xl shadow-sm border border-slate-200">
          {loading ? (
            <div className="p-10 flex justify-center text-slate-400">
              <Loader2 className="animate-spin h-8 w-8 text-blue-500" />
            </div>
          ) : scripts.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <FileCode className="text-slate-400 h-8 w-8" />
              </div>
              <h3 className="text-lg font-medium text-slate-700 mb-1">등록된 진단 스크립트가 없습니다</h3>
              <p className="text-sm text-slate-500 mb-6">위 버튼을 클릭하여 새 진단 스크립트를 생성하고 배포하세요.</p>
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
              >
                첫 번째 스크립트 작성하기
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-medium tracking-wider">
                    <th className="px-6 py-4">스크립트명</th>
                    <th className="px-6 py-4">OS / 카테고리</th>
                    <th className="px-6 py-4">상태</th>
                    <th className="px-6 py-4">최종 수정일</th>
                    <th className="px-6 py-4 text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {scripts.map(script => (
                    <tr key={script.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{script.name}</div>
                        <div className="text-xs text-slate-500 mt-1 max-w-[300px] truncate">{script.description}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex w-max items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            {script.osType}
                          </span>
                          <span className="text-xs text-slate-500">{script.category}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {script.isActive ? (
                          <span className="inline-flex items-center gap-1.5 text-green-600 text-xs font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                            활성화됨
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-slate-500 text-xs font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                            비활성화
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(script.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button className="text-slate-400 hover:text-blue-600 transition-colors p-1" title="수정">
                            <FileCode size={18} />
                          </button>
                          <button className="text-slate-400 hover:text-red-600 transition-colors p-1" title="삭제">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}

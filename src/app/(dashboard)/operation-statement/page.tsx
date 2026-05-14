'use client';
import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import {
  Shield, Target, CheckCircle, AlertTriangle, Activity, FileCheck, User,
  Clock, RefreshCw, Save, Loader2, Search, Edit3, FileText, X,
} from 'lucide-react';

interface UserStatus {
  id: string; userId: string; controlId: string;
  status: string; evidence: string | null; note: string | null;
  reviewedAt: string | null;
}

interface ControlItem {
  id: string; categoryId: string; name: string; standard: string | null;
  description: string | null; order: number; isActive: boolean;
  userStatus: UserStatus | null;
}

interface Category {
  id: string; name: string; description: string | null;
  items: ControlItem[];
}

const STATUS_OPTIONS = ['수립', '문서화', '이행', '모니터링', '개선'];
const STATUS_COLORS: Record<string, string> = {
  수립: 'text-blue-400 bg-blue-900/30 border-blue-800',
  문서화: 'text-cyan-400 bg-cyan-900/30 border-cyan-800',
  이행: 'text-green-400 bg-green-900/30 border-green-800',
  모니터링: 'text-yellow-400 bg-yellow-900/30 border-yellow-800',
  개선: 'text-red-400 bg-red-900/30 border-red-800',
};

export default function OperationStatementPage() {
  const { data: session } = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { fetchControls(); }, []);

  const fetchControls = async () => {
    try {
      const res = await fetch('/api/controls');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const updateStatus = useCallback(async (controlId: string, field: string, value: string) => {
    setSaving(controlId);
    try {
      const body: any = {};
      body[field] = value;
      await fetch(`/api/controls/${controlId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      fetchControls();
    } catch { }
    finally { setSaving(null); }
  }, []);

  const totalItems = categories.reduce((s, c) => s + c.items.length, 0);
  const totalImplemented = categories.reduce((s, c) =>
    s + c.items.filter(i => i.userStatus?.status === '이행' || i.userStatus?.status === '문서화').length, 0);
  const implRate = totalItems > 0 ? Math.round((totalImplemented / totalItems) * 100) : 0;

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
      <div className="grid gap-4 md:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-800" />)}</div>
      <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">운영명세서</h1>
          <p className="mt-1 text-slate-400">ISMS-P 48개 통제항목에 대한 운영 현황 및 이행 증적을 관리합니다</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            placeholder="통제항목 검색..."
            className="w-64 rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center gap-2 text-sm text-slate-400"><Target className="h-4 w-4" /> 전체 이행율</div>
          <p className="mt-2 text-3xl font-bold text-white">{implRate}%</p>
          <div className="mt-2 h-2 rounded-full bg-slate-800">
            <div className={`h-2 rounded-full ${implRate >= 80 ? 'bg-green-500' : implRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${implRate}%` }} />
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center gap-2 text-sm text-slate-400"><FileCheck className="h-4 w-4" /> 이행/문서화 완료</div>
          <p className="mt-2 text-3xl font-bold text-green-400">{totalImplemented}<span className="text-lg text-slate-500">/{totalItems}</span></p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center gap-2 text-sm text-slate-400"><AlertTriangle className="h-4 w-4" /> 개선 필요</div>
          <p className="mt-2 text-3xl font-bold text-yellow-400">
            {categories.reduce((s, c) => s + c.items.filter(i => i.userStatus?.status === '개선' || i.userStatus?.status === '모니터링').length, 0)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center gap-2 text-sm text-slate-400"><Activity className="h-4 w-4" /> 검토 미완료</div>
          <p className="mt-2 text-3xl font-bold text-slate-300">
            {categories.reduce((s, c) => s + c.items.filter(i => !i.userStatus?.reviewedAt).length, 0)}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {categories.map(cat => {
          const filtered = cat.items.filter(i =>
            i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (i.standard || '').toLowerCase().includes(searchTerm.toLowerCase()));
          if (filtered.length === 0 && searchTerm) return null;
          const catImpl = cat.items.filter(i => i.userStatus?.status === '이행' || i.userStatus?.status === '문서화').length;
          const catRate = cat.items.length > 0 ? Math.round((catImpl / cat.items.length) * 100) : 0;

          return (
            <div key={cat.id} className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
              <div className="border-b border-slate-800 bg-slate-800/30 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-cyan-400" />
                    <h3 className="font-semibold text-white">{cat.name}</h3>
                    <span className="text-xs text-slate-500">({cat.items.length}개 항목)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                      <span className="h-2 w-2 rounded-full bg-green-500" />{cat.items.filter(i => i.userStatus?.status === '이행').length}
                      <span className="h-2 w-2 rounded-full bg-yellow-500 ml-2" />{cat.items.filter(i => i.userStatus?.status === '모니터링').length}
                      <span className="h-2 w-2 rounded-full bg-red-500 ml-2" />{cat.items.filter(i => i.userStatus?.status === '개선').length}
                    </div>
                    <span className="text-xs text-slate-400">{catRate}%</span>
                    <div className="w-20 h-1.5 rounded-full bg-slate-800">
                      <div className={`h-1.5 rounded-full ${catRate >= 80 ? 'bg-green-500' : catRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${catRate}%` }} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-slate-800">
                {filtered.map(item => {
                  const us = item.userStatus;
                  return (
                    <div key={item.id} className="p-4 hover:bg-slate-800/20 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-white">{item.name}</span>
                            {item.standard && <span className="text-xs text-slate-500">({item.standard})</span>}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                            <span className="flex items-center gap-1"><User className="h-3 w-3" /> {us?.evidence || '증적 없음'}</span>
                            <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3" /> 연 1회</span>
                            {us?.reviewedAt && <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(us.reviewedAt).toLocaleDateString('ko-KR')}</span>}
                          </div>
                          {us?.note && <p className="mt-1 text-xs text-slate-500 italic">📝 {us.note}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select value={us?.status || '수립'}
                            onChange={e => updateStatus(item.id, 'status', e.target.value)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium outline-none cursor-pointer ${STATUS_COLORS[us?.status || '수립'] || 'text-slate-400 bg-slate-800 border-slate-700'}`}>
                            {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                          <button onClick={() => {
                            const v = prompt('증적 자료명을 입력하세요', us?.evidence || '');
                            if (v !== null) updateStatus(item.id, 'evidence', v || '');
                          }} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white" title="증적 편집">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => {
                            const v = prompt('이용현황/메모를 입력하세요', us?.note || '');
                            if (v !== null) updateStatus(item.id, 'note', v || '');
                          }} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-cyan-400" title="메모 편집">
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          {saving === item.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

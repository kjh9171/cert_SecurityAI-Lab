'use client';
import { useEffect, useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  LineChart, Line,
} from 'recharts';
import {
  LayoutDashboard, FilePlus, History, Save, Target, TrendingUp, AlertTriangle,
  CheckCircle2, Calendar, ChevronRight, Trash2, BarChart3, RadarIcon, Activity,
  ArrowUpRight, ArrowDownRight, Minus, Shield, Edit3, X, Loader2, Search, Lock,
} from 'lucide-react';

interface GapItem {
  id: string;
  controlArea: string;
  controlItem: string;
  controlPurpose: string;
  virtualAsset: string | null;
  mainCheckItems: string;
  evaluation: string | null;
  currentStatus: string | null;
  assessment: string | null;
  score: number | null;
  improvementPlan: string | null;
  relatedEvidence: string | null;
  interviewTarget: string | null;
  year: number;
  createdAt: string;
}

const ASSESSMENT_OPTIONS = ['Y', 'P', 'N', 'NA'];
const CONTROL_AREAS = [
  '1.1 관리체계 기반 마련',
  '1.2 위험 관리',
  '1.3 관리체계 운영',
  '1.4 관리체계 점검 및 개선',
  '2.1 정책, 조직, 자산 관리',
  '2.2 인적 보안',
  '2.3 외부자 보안',
  '2.4 물리 보안',
  '2.5 인증 및 권한관리',
  '2.6 접근통제',
  '2.7 암호화 적용',
  '2.8 정보시스템 도입 및 개발 보안',
  '2.9 시스템 및 서비스 운영관리',
  '2.10 시스템 및 서비스 보안관리',
  '2.11 사고 예방 및 대응',
  '2.12 재해복구',
  '3.1 개인정보 수집 시 보호조치',
  '3.2 개인정보 보유 및 이용 시 보호조치',
  '3.3 개인정보 제공 시 보호조치',
  '3.4 개인정보 파기 시 보호조치',
  '3.5 정보주체 권리보호',
];

export default function GapAnalysisPage() {
  const { data: session, status } = useSession();
  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremium = userPlan === 'PREMIUM';
  const [activeTab, setActiveTab] = useState('dashboard');
  const [items, setItems] = useState<GapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState('');
  const [editingItem, setEditingItem] = useState<GapItem | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    controlArea: '',
    controlItem: '',
    controlPurpose: '',
    virtualAsset: '',
    mainCheckItems: '',
  });

  useEffect(() => { fetchItems(); }, [selectedYear]);

  const fetchItems = async () => {
    try {
      const res = await fetch(`/api/gap-analysis?year=${selectedYear}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleItemUpdate = async (id: string, data: any) => {
    try {
      const res = await fetch('/api/gap-analysis', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...data }),
      });
      if (res.ok) fetchItems();
    } catch (err) { console.error(err); }
  };

  const openEdit = (item: GapItem) => {
    setEditingItem(item);
    setEditForm({
      evaluation: item.evaluation || '',
      currentStatus: item.currentStatus || '',
      assessment: item.assessment || '',
      score: item.score || 0,
      improvementPlan: item.improvementPlan || '',
      relatedEvidence: item.relatedEvidence || '',
      interviewTarget: item.interviewTarget || '',
    });
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    await handleItemUpdate(editingItem.id, editForm);
    setEditingItem(null);
  };

  const handleAdd = async () => {
    if (!addForm.controlArea || !addForm.controlItem || !addForm.controlPurpose || !addForm.mainCheckItems) return;
    setSaving(true);
    try {
      const res = await fetch('/api/gap-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...addForm, year: selectedYear }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setAddForm({ controlArea: '', controlItem: '', controlPurpose: '', virtualAsset: '', mainCheckItems: '' });
        fetchItems();
      }
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/gap-analysis?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchItems();
    } catch { }
  };

  const filteredItems = items.filter(item =>
    item.controlArea.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.controlItem.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.controlPurpose.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedByArea = filteredItems.reduce((acc, item) => {
    if (!acc[item.controlArea]) acc[item.controlArea] = [];
    acc[item.controlArea].push(item);
    return acc;
  }, {} as Record<string, GapItem[]>);

  const avgScore = items.length > 0 ? Math.round(items.reduce((a, i) => a + (i.score || 0), 0) / items.length) : 0;
  const yCount = items.filter(i => i.assessment === 'Y').length;
  const pCount = items.filter(i => i.assessment === 'P').length;
  const nCount = items.filter(i => i.assessment === 'N').length;
  const naCount = items.filter(i => i.assessment === 'NA').length;

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-64 animate-pulse rounded bg-slate-800" />
      <div className="grid gap-6 md:grid-cols-3">{[...Array(3)].map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-800" />)}</div>
    </div>
  );

  if (!isPremium) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-500/10">
            <Lock className="h-8 w-8 text-yellow-500" />
          </div>
          <h2 className="mb-2 text-xl font-bold text-white">PREMIUM 전용 기능</h2>
          <p className="mb-6 text-slate-400">갭 분석 및 운영명세서 관리는 PREMIUM 플랜에서만 사용 가능합니다.</p>
          <a href="/billing" className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-6 py-3 font-medium text-white hover:bg-cyan-500">
            플랜升级하기 <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">ISMS-P 갭 분석</h1>
          <p className="mt-1 text-slate-400">통제항목별 이행 현황과 개선 방안을 분석합니다</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white">
            {Array.from({ length: 5 }, (_, i) => {
              const y = new Date().getFullYear() - 2 + i;
              return <option key={y} value={y}>{y}년</option>;
            })}
          </select>
          <button onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
            <FilePlus className="h-4 w-4" /> 항목 추가
          </button>
        </div>
      </div>

      <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1 w-fit">
        <TabBtn active={activeTab === 'dashboard'} icon={<LayoutDashboard size={16} />} label="대시보드" onClick={() => setActiveTab('dashboard')} />
        <TabBtn active={activeTab === 'analysis'} icon={<FilePlus size={16} />} label="갭 분석 작성" onClick={() => setActiveTab('analysis')} />
        <TabBtn active={activeTab === 'history'} icon={<History size={16} />} label="분석 이력" onClick={() => setActiveTab('history')} />
      </div>

      {activeTab === 'dashboard' && (
        <DashboardView items={items} avgScore={avgScore} yCount={yCount} pCount={pCount} nCount={nCount} naCount={naCount} />
      )}

      {activeTab === 'analysis' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              placeholder="통제항목 검색..."
              className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
          </div>

          {Object.entries(groupedByArea).map(([area, areaItems]) => (
            <div key={area} className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
              <div className="p-4 bg-slate-800/30">
                <h3 className="font-semibold text-white">{area}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-800/20 text-xs text-slate-500">
                      <th className="px-4 py-3 text-left">통제항목</th>
                      <th className="px-4 py-3 text-left">통제 목적</th>
                      <th className="px-4 py-3 text-left">주요 확인사항</th>
                      <th className="px-4 py-3 text-center">평가</th>
                      <th className="px-4 py-3 text-center">점수</th>
                      <th className="px-4 py-3 text-left">현황 및 문제점</th>
                      <th className="px-4 py-3 text-left">개선 방안</th>
                      <th className="px-4 py-3 text-center">작업</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {areaItems.map(item => (
                      <tr key={item.id} className="hover:bg-slate-800/20">
                        <td className="px-4 py-3">
                          <span className="font-medium text-white">{item.controlItem}</span>
                          {item.virtualAsset && <span className="block text-xs text-purple-400 mt-1">가상자산: {item.virtualAsset}</span>}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-xs truncate">{item.controlPurpose}</td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-xs truncate">{item.mainCheckItems}</td>
                        <td className="px-4 py-3 text-center">
                          <select value={item.assessment || ''}
                            onChange={e => handleItemUpdate(item.id, { assessment: e.target.value })}
                            className={`rounded px-2 py-1 text-xs font-medium text-white ${
                              item.assessment === 'Y' ? 'bg-green-600' :
                              item.assessment === 'P' ? 'bg-yellow-600' :
                              item.assessment === 'N' ? 'bg-red-600' : 'bg-slate-600'
                            }`}>
                            <option value="">-</option>
                            {ASSESSMENT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <input type="number" min="0" max="100" value={item.score || 0}
                            onChange={e => handleItemUpdate(item.id, { score: parseInt(e.target.value) || 0 })}
                            className="w-16 rounded bg-slate-800 border border-slate-700 px-2 py-1 text-center text-xs text-white" />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-xs truncate">{item.currentStatus || '-'}</td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-xs truncate">{item.improvementPlan || '-'}</td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => openEdit(item)}
                            className="p-1 rounded text-slate-500 hover:bg-slate-700 hover:text-white">
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDelete(item.id)}
                            className="p-1 rounded text-slate-500 hover:bg-red-900/50 hover:text-red-400">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {filteredItems.length === 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-16 text-center">
              <Target className="h-12 w-12 mx-auto mb-4 text-slate-600" />
              <p className="text-slate-400">갭 분석 항목이 없습니다. 항목을 추가하세요.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">{selectedYear}년 갭 분석 현황</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="rounded-lg bg-green-900/20 border border-green-900/30 p-4 text-center">
                <p className="text-2xl font-bold text-green-400">{yCount}</p>
                <p className="text-xs text-slate-400">Y (적정)</p>
              </div>
              <div className="rounded-lg bg-yellow-900/20 border border-yellow-900/30 p-4 text-center">
                <p className="text-2xl font-bold text-yellow-400">{pCount}</p>
                <p className="text-xs text-slate-400">P (부분적)</p>
              </div>
              <div className="rounded-lg bg-red-900/20 border border-red-900/30 p-4 text-center">
                <p className="text-2xl font-bold text-red-400">{nCount}</p>
                <p className="text-xs text-slate-400">N (미적용)</p>
              </div>
              <div className="rounded-lg bg-slate-800/50 border border-slate-700 p-4 text-center">
                <p className="text-2xl font-bold text-slate-400">{naCount}</p>
                <p className="text-xs text-slate-400">NA (해당없음)</p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: '적정(Y)', value: yCount, fill: '#22c55e' },
                  { name: '부분적(P)', value: pCount, fill: '#eab308' },
                  { name: '미적용(N)', value: nCount, fill: '#ef4444' },
                  { name: '해당없음(NA)', value: naCount, fill: '#64748b' },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8' }} />
                  <YAxis tick={{ fill: '#64748B' }} />
                  <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">갭 분석 상세 편집</h3>
              <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">통제영역</label>
                  <p className="text-sm text-white bg-slate-800 p-2 rounded">{editingItem.controlArea}</p>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">통제항목</label>
                  <p className="text-sm text-white bg-slate-800 p-2 rounded">{editingItem.controlItem}</p>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제 목적</label>
                <p className="text-sm text-slate-300 bg-slate-800 p-2 rounded">{editingItem.controlPurpose}</p>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">주요 확인사항</label>
                <p className="text-sm text-slate-300 bg-slate-800 p-2 rounded whitespace-pre-wrap">{editingItem.mainCheckItems}</p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">항목별 평가</label>
                  <input type="text" value={editForm.evaluation} onChange={e => setEditForm({...editForm, evaluation: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="평가 내용" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">평가 (Y/P/N/NA)</label>
                  <select value={editForm.assessment} onChange={e => setEditForm({...editForm, assessment: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                    <option value="">선택</option>
                    {ASSESSMENT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">점수</label>
                  <input type="number" min="0" max="100" value={editForm.score} onChange={e => setEditForm({...editForm, score: parseInt(e.target.value) || 0})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">현황 및 문제점</label>
                <textarea value={editForm.currentStatus} onChange={e => setEditForm({...editForm, currentStatus: e.target.value})}
                  rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="현재 운영 현황과 발견된 문제점을 기재..." />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">개선 방안</label>
                <textarea value={editForm.improvementPlan} onChange={e => setEditForm({...editForm, improvementPlan: e.target.value})}
                  rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="개선 방안 및 조치 계획..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">관련 증적</label>
                  <input type="text" value={editForm.relatedEvidence} onChange={e => setEditForm({...editForm, relatedEvidence: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="관련 증적자료" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">인터뷰 대상</label>
                  <input type="text" value={editForm.interviewTarget} onChange={e => setEditForm({...editForm, interviewTarget: e.target.value})}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="인터뷰 대상자" />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium text-slate-400 hover:text-white">취소</button>
              <button onClick={saveEdit}
                className="px-6 py-2 rounded-xl bg-cyan-600 text-sm font-medium text-white hover:bg-cyan-500">저장</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">갭 분석 항목 추가</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제영역</label>
                <select value={addForm.controlArea} onChange={e => setAddForm({...addForm, controlArea: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  <option value="">선택</option>
                  {CONTROL_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제항목</label>
                <input type="text" value={addForm.controlItem} onChange={e => setAddForm({...addForm, controlItem: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="1.1.1 경영진의 참여" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">통제 목적</label>
                <textarea value={addForm.controlPurpose} onChange={e => setAddForm({...addForm, controlPurpose: e.target.value})}
                  rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="통제 목적을 입력..." />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">가상자산 (선택)</label>
                <input type="text" value={addForm.virtualAsset} onChange={e => setAddForm({...addForm, virtualAsset: e.target.value})}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="해당 시 입력" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">주요 확인사항</label>
                <textarea value={addForm.mainCheckItems} onChange={e => setAddForm({...addForm, mainCheckItems: e.target.value})}
                  rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="주요 확인사항을 입력..." />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium text-slate-400 hover:text-white">취소</button>
              <button onClick={handleAdd} disabled={saving}
                className="flex items-center gap-2 px-6 py-2 rounded-xl bg-cyan-600 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} 추가
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${active ? 'bg-cyan-600/20 text-cyan-400' : 'text-slate-400 hover:text-white'}`}>
      {icon}{label}
    </button>
  );
}

function DashboardView({ items, avgScore, yCount, pCount, nCount, naCount }: {
  items: GapItem[]; avgScore: number; yCount: number; pCount: number; nCount: number; naCount: number;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-24 text-center">
        <Target className="h-16 w-16 mx-auto mb-4 text-slate-700" />
        <h2 className="text-xl font-bold text-white mb-2">아직 분석 데이터가 없습니다</h2>
        <p className="text-slate-400">첫 번째 갭 분석 항목을 추가하세요</p>
      </div>
    );
  }

  const areaScores = items.reduce((acc, item) => {
    if (!acc[item.controlArea]) acc[item.controlArea] = { scoreSum: 0, count: 0, y: 0, p: 0, n: 0, na: 0 };
    acc[item.controlArea].scoreSum += item.score || 0;
    acc[item.controlArea].count += 1;
    if (item.assessment === 'Y') acc[item.controlArea].y += 1;
    if (item.assessment === 'P') acc[item.controlArea].p += 1;
    if (item.assessment === 'N') acc[item.controlArea].n += 1;
    if (item.assessment === 'NA') acc[item.controlArea].na += 1;
    return acc;
  }, {} as Record<string, { scoreSum: number; count: number; y: number; p: number; n: number; na: number }>);

  const chartData = Object.entries(areaScores)
    .map(([name, data]) => ({ name: name.replace(/^\d+\.\d+\s*/, '').substring(0, 10), score: Math.round(data.scoreSum / data.count) }))
    .sort((a, b) => b.score - a.score);

  const weakAreas = Object.entries(areaScores)
    .filter(([_, data]) => (data.scoreSum / data.count) < 50)
    .map(([name, data]) => ({ name, score: Math.round(data.scoreSum / data.count) }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <SummaryCard title="평균 점수" value={`${avgScore}점`} icon={<Activity className="h-4 w-4" />} color="text-cyan-400" />
        <SummaryCard title="적정 (Y)" value={`${yCount}`} icon={<CheckCircle2 className="h-4 w-4" />} color="text-green-400" />
        <SummaryCard title="부분적 (P)" value={`${pCount}`} icon={<AlertTriangle className="h-4 w-4" />} color="text-yellow-400" />
        <SummaryCard title="미적용 (N)" value={`${nCount}`} icon={<X className="h-4 w-4" />} color="text-red-400" />
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><BarChart3 className="h-4 w-4 text-cyan-400" />영역별 점수</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 120, right: 20, top: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} width={110} />
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
              <Bar dataKey="score" fill="#06B6D4" radius={[0, 4, 4, 0]} name="점수" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800"><h3 className="text-sm font-semibold text-white">영역별 상세 현황</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/30">
                <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase">영역</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">평균점수</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">Y</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">P</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">N</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {Object.entries(areaScores).map(([name, data]) => {
                const avg = Math.round(data.scoreSum / data.count);
                return (
                  <tr key={name} className="hover:bg-slate-800/20">
                    <td className="px-5 py-4"><span className="font-medium text-white text-sm">{name}</span></td>
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-1.5 w-16 rounded-full bg-slate-700 overflow-hidden">
                          <div className={`h-full rounded-full ${avg < 30 ? 'bg-red-500' : avg < 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${avg}%` }} />
                        </div>
                        <span className="text-sm font-bold text-white w-10">{avg}점</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center text-sm text-green-400">{data.y}</td>
                    <td className="px-5 py-4 text-center text-sm text-yellow-400">{data.p}</td>
                    <td className="px-5 py-4 text-center text-sm text-red-400">{data.n}</td>
                    <td className="px-5 py-4 text-center">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${avg >= 70 ? 'bg-green-900/30 text-green-400' : avg >= 40 ? 'bg-yellow-900/30 text-yellow-400' : 'bg-red-900/30 text-red-400'}`}>
                        {avg >= 70 ? '양호' : avg >= 40 ? '보통' : '미흡'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {weakAreas.length > 0 && (
        <div className="rounded-xl border border-red-900/30 bg-red-900/10 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5 shrink-0" />
            <div>
              <h3 className="font-semibold text-red-400 mb-2">집중 보완 필요 영역</h3>
              <div className="flex flex-wrap gap-2">
                {weakAreas.map(wa => (
                  <span key={wa.name} className="inline-flex items-center gap-1 rounded-full bg-red-900/20 px-3 py-1 text-sm text-red-300">
                    {wa.name} ({wa.score}점)
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, color }: {
  title: string; value: string; icon: React.ReactNode; color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        <span className="text-slate-500">{icon}</span>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

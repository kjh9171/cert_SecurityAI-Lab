'use client';

import { useState, useEffect } from 'react';
import {
  Shield, List, BarChart2, Map as MapIcon, Download, Loader2,
  AlertCircle, AlertTriangle, Info, CheckCircle
} from 'lucide-react';
import { SEV, scoreColor } from '@/data/mock-data';
import dynamic from 'next/dynamic';

const BarChart = dynamic(() => import('recharts').then(m => m.BarChart), { ssr: false });
const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
const Bar = dynamic(() => import('recharts').then(m => m.Bar), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(m => m.CartesianGrid), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(m => m.YAxis), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false });
const PieChart = dynamic(() => import('recharts').then(m => m.PieChart), { ssr: false });
const Pie = dynamic(() => import('recharts').then(m => m.Pie), { ssr: false });

interface ReportPageProps {
  assetId: string;
  reportId?: string;
}

export default function ReportPage({ assetId, reportId: _reportId }: ReportPageProps) {
  const [tab, setTab] = useState<'summary' | 'detail' | 'matrix' | 'isms'>('summary');
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => { fetchReport(); }, [assetId]);

  const fetchReport = async () => {
    setLoading(true); setError('');
    try {
      const url = assetId ? `/api/reports?id=${assetId}` : '/api/reports';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReport(data.report || data);
      } else { setError('보고서를 불러올 수 없습니다.'); }
    } catch (err) { setError('보고서 조회 중 오류가 발생했습니다.'); }
    finally { setLoading(false); }
  };

  const handleDownloadPdf = async () => {
    if (!report?.id) return;
    try {
      const res = await fetch(`/api/reports/${report.id}/pdf`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `CERTLAB_Report_${report.id}.pdf`; a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) { console.error('PDF download failed:', err); }
  };

  const getSummary = () => {
    if (report?.results?.executiveSummary) return report.results.executiveSummary;
    if (report?.executiveSummary) return report.executiveSummary;
    return {
      totalVulns: report?.vulnCount || 0,
      critical: report?.criticalCount || 0,
      high: report?.highCount || report?.results?.highCount || 0,
      medium: report?.mediumCount || report?.results?.mediumCount || 0,
      low: report?.lowCount || report?.results?.lowCount || 0,
      complianceScore: report?.score || report?.results?.complianceScore || 0,
      riskLevel: report?.riskLevel || report?.results?.riskLevel || 'MEDIUM',
    };
  };

  const getVulnerabilities = () => {
    if (report?.results?.vulnerabilities) return report.results.vulnerabilities;
    if (report?.findings) return Array.isArray(report.findings) ? report.findings : [];
    return [];
  };

  const TABS = [
    { id: 'summary', label: '총평', Icon: Shield },
    { id: 'detail', label: '상세 분석', Icon: List },
    { id: 'matrix', label: '매트릭스·차트', Icon: BarChart2 },
    { id: 'isms', label: 'ISMS-P 매핑', Icon: MapIcon },
  ] as const;

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">보고서를 불러오는 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <p className="text-sm text-slate-400">{error}</p>
      </div>
    );
  }

  const summary = report ? getSummary() : null;
  const vulnerabilities = getVulnerabilities();

  return (
    <div className="space-y-4">
      {/* 보고서 메타 헤더 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex justify-between items-start">
        <div>
          <p className="text-[10px] text-slate-500 mb-1">CERT Security Lab · 기술적 취약점 분석 보고서</p>
          <h2 className="text-lg font-medium text-white mb-1">{report?.title || report?.hostname || '보안 진단'} 취약점 진단 결과</h2>
          <p className="text-[11px] text-slate-500">진단일: {report?.createdAt ? new Date(report.createdAt).toLocaleDateString('ko-KR') : '-'} · OS: {report?.osType || report?.os || '-'} · IP: {report?.ipAddress || '-'}</p>
        </div>
        <button onClick={handleDownloadPdf} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs transition-colors">
          <Download className="h-3 w-3" /> PDF
        </button>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1 bg-slate-800/50 p-1.5 rounded-xl w-fit">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === id ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-white'
            }`}>
            <Icon className="h-3 w-3" /> {label}
          </button>
        ))}
      </div>

      {/* 탭 콘텐츠 */}
      {tab === 'summary' && summary && (
        <TabSummary
          score={summary.complianceScore || report?.score || 0}
          criticalCount={summary.critical || 0}
          highCount={summary.high || 0}
          mediumCount={summary.medium || 0}
          lowCount={summary.low || 0}
          aiSummary={report?.summary || report?.results?.aiSummary || '분석 결과가 없습니다.'}
          criticalItems={(vulnerabilities.filter((v: any) => v.severity === 'CRITICAL' || v.severity === '치명').slice(0, 5) as any[]) || []}
        />
      )}
      {tab === 'detail' && <TabDetail vulnerabilities={vulnerabilities} />}
      {tab === 'matrix' && <TabMatrix vulnerabilities={vulnerabilities} />}
      {tab === 'isms' && <TabISMS />}
    </div>
  );
}

/* ── Tab: 총평 ── */
function TabSummary({ score, criticalCount, highCount, mediumCount, lowCount, aiSummary, criticalItems }: {
  score: number; criticalCount: number; highCount: number; mediumCount: number; lowCount: number;
  aiSummary: string; criticalItems: Array<{ id: string; title: string; fix: string; isms: string }>;
}) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * (score / 100);
  const offset = circumference * 0.25;

  return (
    <div className="space-y-3">
      {/* 종합 보안 점수 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex items-center gap-4">
        <svg width="86" height="86" viewBox="0 0 86 86" className="shrink-0">
          <circle cx="43" cy="43" r={radius} fill="none" stroke="#FCEBEB" strokeWidth="8" />
          <circle cx="43" cy="43" r={radius} fill="none" stroke="#E24B4A" strokeWidth="8"
            strokeDasharray={`${filled} ${circumference - filled}`} strokeDashoffset={offset}
            strokeLinecap="round" transform="rotate(-90 43 43)" />
          <text x="43" y="46" textAnchor="middle" fontSize="19" fontWeight="500" fill="#E24B4A">{score}</text>
          <text x="43" y="57" textAnchor="middle" fontSize="9" fill="#888">/ 100</text>
        </svg>
        <div className="flex-1">
          <div className="font-medium text-white text-sm mb-1">
            보안 등급: <span style={{ color: score < 60 ? '#E24B4A' : score < 75 ? '#EF9F27' : '#639922' }}>
              {score < 60 ? '위험 (D)' : score < 75 ? '보통 (C)' : '양호 (B)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mb-2.5 leading-relaxed">
            전체 {criticalCount + highCount + mediumCount + lowCount}개 항목 중 취약점 발견. 치명 {criticalCount}건에 대한 즉각적인 조치가 필요합니다.
          </p>
          <div className="flex gap-1.5">
            {[
              ['치명', criticalCount, '#FCEBEB', '#A32D2D'],
              ['높음', highCount, '#FAEEDA', '#854F0B'],
              ['보통', mediumCount, '#E6F1FB', '#185FA5'],
              ['낮음', lowCount, '#EAF3DE', '#3B6D11'],
            ].filter(([, c]) => (c as number) > 0).map(([label, count, bg, color]) => (
              <div key={label as string} className="px-2.5 py-1 rounded-lg text-center" style={{ background: bg as string }}>
                <div className="text-sm font-medium" style={{ color: color as string }}>{count as number}</div>
                <div className="text-[9px]" style={{ color: color as string }}>{label as string}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI 종합 총평 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="flex items-center gap-1.5 font-medium text-white text-xs mb-2.5">
          <Shield className="h-3.5 w-3.5 text-cyan-400" /> AI 종합 분석 총평
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">{aiSummary}</p>
      </div>

      {/* 치명 항목 즉시 조치 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="font-medium text-xs text-white mb-2.5">즉시 조치 필요 — 치명 항목 ({criticalCount}건)</div>
        {criticalItems.length > 0 ? (
          <div className="space-y-2">
            {criticalItems.slice(0, 5).map((item, i) => (
              <div key={i} className="flex gap-2.5 py-2 border-t border-slate-800/50 items-start">
                <AlertCircle className="h-3 w-3 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-medium text-white">{item.title}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                    {item.id} · ISMS-P {item.isms} · {item.fix}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">치명 항목이 없습니다.</p>
        )}
      </div>
    </div>
  );
}

/* ── Tab: 상세 분석 ── */
function TabDetail({ vulnerabilities }: { vulnerabilities: any[] }) {
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');

  const filtered = filter === 'ALL' ? vulnerabilities : vulnerabilities.filter((v: any) => v.severity === filter);
  const sorted = [...filtered].sort((a, b) => {
    const order = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
    return order.indexOf(a.severity) - order.indexOf(b.severity);
  });

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      {/* 필터 */}
      <div className="flex gap-1.5 mb-3 flex-wrap">
        {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => (
          <button key={s} onClick={() => setFilter(s as any)}
            className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${
              filter === s ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}>
            {s === 'ALL' ? `전체 (${vulnerabilities.length})` : `${SEV[s as keyof typeof SEV]?.label || s} (${vulnerabilities.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <p className="text-center text-slate-500 py-8">취약점이 없습니다.</p>
      ) : (
        <div className="space-y-1">
          {sorted.map((v: any, i) => {
            const s = SEV[v.severity as keyof typeof SEV] || SEV.MEDIUM;
            return (
              <div key={v.id || i} className="flex gap-2.5 py-2.5 border-t border-slate-800/50 items-start">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-medium shrink-0 mt-0.5"
                  style={{ background: s.light, color: s.dark, minWidth: '24px', textAlign: 'center' }}>
                  {s.label}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-white mb-1">{v.item || v.title || v.name}</div>
                  <div className="flex gap-1.5 text-[10px] text-slate-500 flex-wrap items-center">
                    {v.id && <span className="font-mono">{v.id}</span>}
                    {v.category && <><span>·</span><span>{v.category}</span></>}
                    {v.isms && <><span>·</span><span>ISMS-P {v.isms}</span></>}
                    {v.status && (
                      <span className={`px-1 py-0.5 rounded ${
                        v.status === '조치완료' || v.status === 'FIXED' || v.status === 'RESOLVED'
                          ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                      }`}>
                        {v.status}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">→ {v.fix || v.remediation?.action || v.remediation}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Tab: 매트릭스·차트 ── */
function TabMatrix({ vulnerabilities }: { vulnerabilities: any[] }) {
  const sevData = [
    { name: '치명', value: vulnerabilities.filter((v: any) => v.severity === 'CRITICAL').length, color: '#E24B4A' },
    { name: '높음', value: vulnerabilities.filter((v: any) => v.severity === 'HIGH').length, color: '#EF9F27' },
    { name: '보통', value: vulnerabilities.filter((v: any) => v.severity === 'MEDIUM').length, color: '#378ADD' },
    { name: '낮음', value: vulnerabilities.filter((v: any) => v.severity === 'LOW').length, color: '#639922' },
  ];
  const totalSev = sevData.reduce((s, d) => s + d.value, 0);

  const categoryNames = Array.from(new Set(vulnerabilities.map((v: any) => v.category || v.categoria || '기타')));
  const catData = categoryNames.map(name => ({
    name,
    CRITICAL: vulnerabilities.filter((v: any) => (v.category || v.categoria || '기타') === name && v.severity === 'CRITICAL').length,
    HIGH: vulnerabilities.filter((v: any) => (v.category || v.categoria || '기타') === name && v.severity === 'HIGH').length,
    MEDIUM: vulnerabilities.filter((v: any) => (v.category || v.categoria || '기타') === name && v.severity === 'MEDIUM').length,
    LOW: vulnerabilities.filter((v: any) => (v.category || v.categoria || '기타') === name && v.severity === 'LOW').length,
  }));

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
        <div className="font-medium text-xs text-white mb-2.5">카테고리별 취약점 분포</div>
        <div className="flex gap-2 mb-2 flex-wrap">
          {[['치명', '#E24B4A'], ['높음', '#EF9F27'], ['보통', '#378ADD'], ['낮음', '#639922']].map(([l, c]) => (
            <span key={l as string} className="flex items-center gap-1 text-[11px] text-slate-400">
              <span className="w-2 h-2 rounded-sm inline-block" style={{ background: c as string }} />
              {l as string}
            </span>
          ))}
        </div>
        {catData.length > 0 && totalSev > 0 ? (
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: '11px' }} />
                <Bar dataKey="CRITICAL" stackId="a" fill="#E24B4A" name="치명" />
                <Bar dataKey="HIGH" stackId="a" fill="#EF9F27" name="높음" />
                <Bar dataKey="MEDIUM" stackId="a" fill="#378ADD" name="보통" />
                <Bar dataKey="LOW" stackId="a" fill="#639922" name="낮음" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-center text-slate-500 py-8">데이터가 없습니다.</p>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex gap-4 items-center">
        {totalSev > 0 ? (
          <>
            <div className="w-32 h-32 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sevData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value" paddingAngle={2}>
                    {sevData.map((entry, i) => (
                      <circle key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1">
              <div className="font-medium text-xs text-white mb-2.5">심각도별 분포 (총 {totalSev}건)</div>
              {sevData.filter(d => d.value > 0).map((d) => (
                <div key={d.name} className="flex items-center gap-2 mb-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                  <span className="text-[11px] min-w-[28px]">{d.name}</span>
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                    <div className="h-full rounded-sm" style={{ width: `${(d.value / totalSev) * 100}%`, background: d.color }} />
                  </div>
                  <span className="text-[11px] text-slate-400 min-w-[24px] text-right">{d.value}건</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-slate-500 py-8 w-full">데이터가 없습니다.</p>
        )}
      </div>
    </div>
  );
}

/* ── Tab: ISMS-P 매핑 ── */
function TabISMS() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/controls');
      if (res.ok) {
        const json = await res.json();
        const categories = json.categories || [];
        const items: any[] = [];
        categories.forEach((cat: any) => {
          (cat.items || []).forEach((item: any) => {
            items.push({
              control: item.id?.slice(0, 6) || cat.id?.slice(0, 6) || '-',
              title: item.name || item.description || cat.name,
              total: 1,
              pass: item.userStatus?.status === '이행' || item.userStatus?.status === '문서화' ? 1 : 0,
            });
          });
        });
        setData(items.length > 0 ? items : []);
      }
    } catch (err) { console.error('Failed to fetch controls:', err); }
    finally { setLoading(false); }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
      </div>
    );
  }

  const totalPass = data.filter(d => d.pass > 0).length;
  const totalItems = data.length;
  const overallRate = totalItems > 0 ? Math.round((totalPass / totalItems) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="font-medium text-xs text-white mb-1">ISMS-P 통제항목 준수 현황</div>
      <p className="text-[11px] text-slate-500 mb-4">진단 결과 자동 매핑 · 총 {totalItems}개 통제항목</p>

      {data.length === 0 ? (
        <p className="text-center text-slate-500 py-8">통제항목 데이터가 없습니다.</p>
      ) : (
        data.map((r, i) => {
          const rate = Math.round((r.pass / r.total) * 100);
          const barColor = rate === 100 ? '#639922' : rate >= 50 ? '#EF9F27' : '#E24B4A';
          return (
            <div key={i} className="flex items-center gap-2.5 py-2 border-t border-slate-800/50">
              <div className="min-w-[42px] font-mono text-[11px] font-medium text-cyan-400 shrink-0">
                {r.control}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs mb-1">{r.title}</div>
                <div className="h-1 bg-slate-800 rounded-sm overflow-hidden">
                  <div className="h-full rounded-sm" style={{ width: `${rate}%`, background: barColor }} />
                </div>
              </div>
              <div className="min-w-[60px] text-right text-xs">
                <span style={{ color: barColor, fontWeight: 500 }}>{rate}%</span>
                <span className="ml-1 text-slate-500">{r.pass}/{r.total}</span>
              </div>
            </div>
          );
        })
      )}

      <div className="mt-3 p-3 rounded-lg bg-slate-800/50 flex justify-between items-center">
        <span className="text-xs font-medium text-white">전체 ISMS-P 준수율</span>
        <div>
          <span className="text-lg font-bold" style={{ color: '#EF9F27' }}>{overallRate}%</span>
          <span className="ml-1.5 text-[11px] text-slate-500">{totalPass}/{totalItems} 통과</span>
        </div>
      </div>
    </div>
  );
}

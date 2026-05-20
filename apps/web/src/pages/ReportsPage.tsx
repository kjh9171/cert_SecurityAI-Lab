import React, { useState, useEffect } from 'react';
import { reports as reportsApi, assets as assetsApi } from '../services/api';

type ReportTab = 'vulnerability' | 'operations' | 'gap' | 'comparison' | 'list';

const exportToCSV = (data: any[], filename: string) => {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(h => {
      const val = row[h];
      if (val === null || val === undefined) return '';
      const str = String(val);
      return str.includes(',') || str.includes('"') || str.includes('\n') 
        ? `"${str.replace(/"/g, '""')}"` 
        : str;
    }).join(','))
  ].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
};

const exportToJSON = (data: any[], filename: string) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.json`;
  link.click();
};

export default function ReportsPage() {
  const [tab, setTab] = useState<ReportTab>('vulnerability');
  const [reportList, setReportList] = useState<any[]>([]);
  const [assetList, setAssetList] = useState<any[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<string>('');
  const [vulnData, setVulnData] = useState<any[]>([]);
  const [gapReport, setGapReport] = useState<any[]>([]);
  const [opsReport, setOpsReport] = useState<any[]>([]);
  const [comparisonData, setComparisonData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());

  const years = [new Date().getFullYear() - 2, new Date().getFullYear() - 1, new Date().getFullYear()];

  useEffect(() => {
    Promise.all([reportsApi.list(), assetsApi.list()])
      .then(([reports, assets]) => { setReportList(reports); setAssetList(assets); })
      .catch(console.error).finally(() => setLoading(false));
  }, []);

  const loadVulnReport = async (assetId: string) => {
    setSelectedAsset(assetId);
    setLoading(true);
    try {
      const data = await reportsApi.vulnerabilities(assetId);
      setVulnData(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const loadGapReport = async (year: number) => {
    setReportYear(year);
    setLoading(true);
    try {
      const [gap, ops] = await Promise.all([reportsApi.gap(year), reportsApi.operations(year)]);
      setGapReport(gap);
      setOpsReport(ops);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const loadComparison = async () => {
    setLoading(true);
    try {
      const data = await reportsApi.comparison();
      setComparisonData(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const tabs = [
    { id: 'vulnerability' as ReportTab, label: '🔍 취약점 진단', icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
    { id: 'operations' as ReportTab, label: '📋 운영명세서', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { id: 'gap' as ReportTab, label: '📊 갭 분석', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
    { id: 'comparison' as ReportTab, label: '📈 연도별 비교', icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6' },
    { id: 'list' as ReportTab, label: '📁 보고서 목록', icon: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z' },
  ];

  const severityConfig: Record<string, { bg: string; text: string; label: string }> = {
    critical: { bg: 'bg-red-100', text: 'text-red-700', label: '치명' },
    high: { bg: 'bg-orange-100', text: 'text-orange-700', label: '높음' },
    medium: { bg: 'bg-amber-100', text: 'text-amber-700', label: '보통' },
    low: { bg: 'bg-blue-100', text: 'text-blue-700', label: '낮음' },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">보안 보고서</h1>
        <p className="text-sm text-gray-500">취약점 진단, 운영명세서 및 갭 분석 보고서</p>
      </div>

      {/* 탭 */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); if (t.id === 'comparison') loadComparison(); }}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
              tab === t.id ? 'bg-slate-800 text-white shadow-lg' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* 취약점 보고서 */}
      {tab === 'vulnerability' && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap items-center justify-between">
            <div className="flex gap-2 flex-wrap">
              {assetList.map(a => (
                <button key={a.id} onClick={() => loadVulnReport(a.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition ${
                    selectedAsset === a.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                  }`}>
                  {a.name}
                  {a.score && <span className={`ml-2 text-xs ${a.score < 60 ? 'text-red-300' : a.score < 80 ? 'text-amber-300' : 'text-emerald-300'}`}>({a.score}점)</span>}
                </button>
              ))}
            </div>
            {vulnData.length > 0 && (
              <div className="flex gap-2">
                <button onClick={() => exportToCSV(vulnData, 'vulnerability_report')} className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-medium hover:bg-emerald-600 transition">
                  📥 CSV
                </button>
                <button onClick={() => exportToJSON(vulnData, 'vulnerability_report')} className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-medium hover:bg-blue-600 transition">
                  📥 JSON
                </button>
                <button onClick={() => window.print()} className="px-3 py-1.5 bg-gray-500 text-white rounded-lg text-xs font-medium hover:bg-gray-600 transition">
                  🖨️ 인쇄
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
          ) : vulnData.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { key: 'critical', label: '치명(Critical)', color: 'red' },
                  { key: 'high', label: '높음(High)', color: 'orange' },
                  { key: 'medium', label: '보통(Medium)', color: 'amber' },
                  { key: 'low', label: '낮음(Low)', color: 'blue' },
                ].map(s => (
                  <div key={s.key} className={`bg-white border border-${s.color}-200 rounded-xl p-4 shadow-sm text-center`}>
                    <p className={`text-3xl font-bold text-${s.color}-600`}>{vulnData.filter(v => v.severity === s.key).length}</p>
                    <p className={`text-xs text-${s.color}-600 font-medium`}>{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">취약점 상세</h3>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-gray-500 font-medium border-b">
                      <th className="p-4 text-left">취약점</th>
                      <th className="p-4">심각도</th>
                      <th className="p-4">카테고리</th>
                      <th className="p-4">상태</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {vulnData.map(v => {
                      const sev = severityConfig[v.severity] || severityConfig.low;
                      return (
                        <tr key={v.id} className="hover:bg-slate-50/40">
                          <td className="p-4 font-medium text-gray-900">{v.title}</td>
                          <td className="p-4">
                            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${sev.bg} ${sev.text}`}>{sev.label}</span>
                          </td>
                          <td className="p-4 text-gray-500">{v.category || '-'}</td>
                          <td className="p-4">
                            <span className={`text-xs px-2.5 py-1 rounded-full ${v.status === 'open' ? 'bg-red-100 text-red-700' : v.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {v.status === 'open' ? '미해결' : v.status === 'resolved' ? '해결' : '진행중'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : selectedAsset ? (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <p className="text-gray-500 font-medium">취약점 데이터가 없습니다</p>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-500 font-medium">자산을 선택하여 취약점 보고서를 확인하세요</p>
            </div>
          )}
        </div>
      )}

      {/* 운영명세서 보고서 */}
      {tab === 'operations' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {years.map(y => (
              <button key={y} onClick={() => loadGapReport(y)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${reportYear === y ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
                {y}년
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
          ) : opsReport.length > 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-gray-900">운영명세서 ({reportYear}년)</h3>
                <span className="text-sm text-gray-500">{opsReport.length}개 항목</span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-gray-500 font-medium border-b">
                    <th className="p-4 text-left">통제항목</th>
                    <th className="p-4">도메인</th>
                    <th className="p-4">상태</th>
                    <th className="p-4 text-left">운영현황</th>
                    <th className="p-4 text-left">참조문서</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {opsReport.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/40">
                      <td className="p-4 font-medium text-gray-900">{r.control_id} {r.title}</td>
                      <td className="p-4 text-gray-500">{r.domain?.split('. ')[0]}</td>
                      <td className="p-4">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${r.status === 'Y' ? 'bg-emerald-100 text-emerald-700' : r.status === 'N' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                          {r.status === 'Y' ? '이행' : r.status === 'N' ? '미이행' : 'N/A'}
                        </span>
                      </td>
                      <td className="p-4 text-gray-500 max-w-[200px] truncate">{r.op_detail || '-'}</td>
                      <td className="p-4 text-gray-500 max-w-[150px] truncate">{r.rel_doc || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-500 font-medium">데이터가 없습니다</p>
            </div>
          )}
        </div>
      )}

      {/* 갭 분석 보고서 */}
      {tab === 'gap' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {years.map(y => (
              <button key={y} onClick={() => loadGapReport(y)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${reportYear === y ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
                {y}년
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
          ) : gapReport.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-sm text-center">
                  <p className="text-2xl font-bold text-emerald-600">{gapReport.filter(r => r.gap_status === 'YES').length}</p>
                  <p className="text-xs text-emerald-600 font-medium">이행 완료</p>
                </div>
                <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-sm text-center">
                  <p className="text-2xl font-bold text-amber-600">{gapReport.filter(r => r.gap_status === 'PARTIAL').length}</p>
                  <p className="text-xs text-amber-600 font-medium">부분 이행</p>
                </div>
                <div className="bg-white border border-red-200 rounded-xl p-5 shadow-sm text-center">
                  <p className="text-2xl font-bold text-red-600">{gapReport.filter(r => r.gap_status === 'NO').length}</p>
                  <p className="text-xs text-red-600 font-medium">미이행</p>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">갭 분석 ({reportYear}년)</h3>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-gray-500 font-medium border-b">
                      <th className="p-4 text-left">통제항목</th>
                      <th className="p-4">도메인</th>
                      <th className="p-4">상태</th>
                      <th className="p-4 text-left">갭 사유</th>
                      <th className="p-4 text-left">Action Plan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {gapReport.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/40">
                        <td className="p-4 font-medium text-gray-900">{r.control_id} {r.title}</td>
                        <td className="p-4 text-gray-500">{r.domain?.split('. ')[0]}</td>
                        <td className="p-4">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${r.gap_status === 'YES' ? 'bg-emerald-100 text-emerald-700' : r.gap_status === 'PARTIAL' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                            {r.gap_status === 'YES' ? '이행' : r.gap_status === 'PARTIAL' ? '부분' : '미이행'}
                          </span>
                        </td>
                        <td className="p-4 text-gray-500 max-w-[200px] truncate">{r.gap_finding || '-'}</td>
                        <td className="p-4 text-gray-500 max-w-[200px] truncate">{r.gap_action || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-500 font-medium">데이터가 없습니다</p>
            </div>
          )}
        </div>
      )}

      {/* 연도별 비교 */}
      {tab === 'comparison' && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4">연도별 종합 비교</h3>
            {comparisonData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData.map(d => ({ ...d, year: String(d.year) }))} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="avg_score" stroke="#3B82F6" strokeWidth={3} name="평균 준수 점수" dot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-gray-400">
                <p>비교 데이터가 없습니다</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparisonData.map((d: any) => (
              <div key={d.year} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
                <p className="text-sm text-gray-500 font-medium">{d.year}년</p>
                <p className="text-4xl font-bold mt-2" style={{ color: d.avg_score < 60 ? '#EF4444' : d.avg_score < 80 ? '#F59E0B' : '#10B981' }}>{d.avg_score}점</p>
                <p className="text-xs text-gray-400 mt-2">준수: {d.compliant_count}/{d.total_count}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 보고서 목록 */}
      {tab === 'list' && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900">생성된 보고서</h3>
          </div>
          {reportList.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                  <path d="M15 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7Z"/><path d="M14 2v4a2 2 0 002 2h4"/>
                </svg>
              </div>
              <p className="text-gray-500 font-medium">생성된 보고서가 없습니다</p>
              <p className="text-sm text-gray-400 mt-1">서버 진단을 실행하면 보고서가 자동 생성됩니다</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-gray-500 font-medium border-b">
                  <th className="p-4 text-left">제목</th>
                  <th className="p-4">자산</th>
                  <th className="p-4">형식</th>
                  <th className="p-4">다운로드</th>
                  <th className="p-4 text-right">생성일</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reportList.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/40">
                    <td className="p-4 font-medium text-gray-900">{r.title}</td>
                    <td className="p-4 text-center text-gray-500">{r.asset_name || '-'}</td>
                    <td className="p-4 text-center">
                      <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-bold uppercase">{r.format}</span>
                    </td>
                    <td className="p-4 text-center text-gray-500">{r.download_count || 0}회</td>
                    <td className="p-4 text-right text-gray-500">{new Date(r.created_at).toLocaleDateString('ko-KR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { reports as reportsApi, assets as assetsApi, gap as gapApi } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

type ReportTab = 'vulnerability' | 'operations' | 'gap' | 'comparison' | 'list';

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
    { id: 'vulnerability' as ReportTab, label: '취약점 진단 보고서' },
    { id: 'operations' as ReportTab, label: '운영명세서 보고서' },
    { id: 'gap' as ReportTab, label: '갭 분석 보고서' },
    { id: 'comparison' as ReportTab, label: '연도별 비교 보고서' },
    { id: 'list' as ReportTab, label: '보고서 목록' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">보고서</h1>
          <p className="text-sm text-gray-500">진단 결과, 운영명세서 및 갭 분석 보고서</p>
        </div>
      </div>

      <div className="flex gap-1 flex-wrap bg-slate-100 p-1 rounded-xl">
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); if (t.id === 'comparison') loadComparison(); }}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition ${tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'vulnerability' && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            {assetList.map(a => (
              <button key={a.id} onClick={() => loadVulnReport(a.id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold border transition ${selectedAsset === a.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
                {a.name}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />
          ) : vulnData.length > 0 ? (
            <div className="space-y-4">
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <h3 className="text-sm font-bold text-gray-900 mb-4">취약점 진단 상세</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 bg-red-50 rounded-xl text-center">
                    <p className="text-2xl font-bold text-red-500">{vulnData.filter(v => v.severity === 'critical').length}</p>
                    <p className="text-[10px] text-red-600 font-medium">치명(Critical)</p>
                  </div>
                  <div className="p-4 bg-amber-50 rounded-xl text-center">
                    <p className="text-2xl font-bold text-amber-500">{vulnData.filter(v => v.severity === 'high').length}</p>
                    <p className="text-[10px] text-amber-600 font-medium">높음(High)</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-xl text-center">
                    <p className="text-2xl font-bold text-blue-500">{vulnData.filter(v => v.severity === 'medium').length}</p>
                    <p className="text-[10px] text-blue-600 font-medium">보통(Medium)</p>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-xl text-center">
                    <p className="text-2xl font-bold text-emerald-500">{vulnData.filter(v => v.severity === 'low').length}</p>
                    <p className="text-[10px] text-emerald-600 font-medium">낮음(Low)</p>
                  </div>
                </div>

                <table className="w-full text-xs">
                  <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-3 text-left">취약점</th><th className="p-3">심각도</th><th className="p-3">카테고리</th><th className="p-3">상태</th></tr></thead>
                  <tbody className="divide-y divide-gray-100">
                    {vulnData.map(v => (
                      <tr key={v.id} className="hover:bg-slate-50/40">
                        <td className="p-3 font-medium text-gray-900">{v.title}</td>
                        <td className="p-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${v.severity === 'critical' ? 'bg-red-100 text-red-700' : v.severity === 'high' ? 'bg-amber-100 text-amber-700' : v.severity === 'medium' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {v.severity}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500">{v.category || '-'}</td>
                        <td className="p-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${v.status === 'open' ? 'bg-red-100 text-red-700' : v.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{v.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : selectedAsset ? (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-400 font-medium">취약점 데이터가 없습니다.</p>
              <p className="text-xs text-gray-400 mt-1">선택한 자산의 진단 결과가 없습니다.</p>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-400 font-medium">자산을 선택하여 취약점 진단 보고서를 확인하세요.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'operations' && (
        <div className="space-y-4">
          <div className="flex gap-2 bg-slate-100 p-1 rounded-xl self-start">
            {years.map(y => (
              <button key={y} onClick={() => loadGapReport(y)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${reportYear === y ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                {y}년
              </button>
            ))}
          </div>

          {loading ? (
            <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />
          ) : opsReport.length > 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-900">운영명세서 보고서 ({reportYear}년)</h3>
              </div>
              <table className="w-full text-xs">
                <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-3 text-left">통제항목</th><th className="p-3">도메인</th><th className="p-3">상태</th><th className="p-3 text-left">운영현황</th><th className="p-3 text-left">참조문서</th></tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {opsReport.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/40">
                      <td className="p-3 font-bold text-gray-900">{r.control_id} {r.title}</td>
                      <td className="p-3 text-gray-500">{r.domain?.split('. ')[0]}</td>
                      <td className="p-3"><span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.status === 'Y' ? 'bg-emerald-100 text-emerald-700' : r.status === 'N' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>{r.status}</span></td>
                      <td className="p-3 text-gray-500 max-w-[200px] truncate">{r.op_detail || '-'}</td>
                      <td className="p-3 text-gray-500 max-w-[150px] truncate">{r.rel_doc || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-400 font-medium">운영명세서 데이터가 없습니다.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'gap' && (
        <div className="space-y-4">
          <div className="flex gap-2 bg-slate-100 p-1 rounded-xl self-start">
            {years.map(y => (
              <button key={y} onClick={() => loadGapReport(y)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${reportYear === y ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                {y}년
              </button>
            ))}
          </div>

          {loading ? (
            <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />
          ) : gapReport.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                  <p className="text-xs text-gray-500">이행 완료</p>
                  <p className="text-2xl font-bold text-emerald-600">{gapReport.filter(r => r.gap_status === 'YES').length}건</p>
                </div>
                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                  <p className="text-xs text-gray-500">부분 이행</p>
                  <p className="text-2xl font-bold text-amber-500">{gapReport.filter(r => r.gap_status === 'PARTIAL').length}건</p>
                </div>
                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                  <p className="text-xs text-gray-500">미이행</p>
                  <p className="text-2xl font-bold text-red-500">{gapReport.filter(r => r.gap_status === 'NO').length}건</p>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="p-5 border-b border-gray-100"><h3 className="text-sm font-bold text-gray-900">갭 분석 보고서 ({reportYear}년)</h3></div>
                <table className="w-full text-xs">
                  <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-3 text-left">통제항목</th><th className="p-3">도메인</th><th className="p-3">상태</th><th className="p-3 text-left">갭 사유</th><th className="p-3 text-left">Action Plan</th></tr></thead>
                  <tbody className="divide-y divide-gray-100">
                    {gapReport.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/40">
                        <td className="p-3 font-bold text-gray-900">{r.control_id} {r.title}</td>
                        <td className="p-3 text-gray-500">{r.domain?.split('. ')[0]}</td>
                        <td className="p-3"><span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.gap_status === 'YES' ? 'bg-emerald-100 text-emerald-700' : r.gap_status === 'PARTIAL' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{r.gap_status}</span></td>
                        <td className="p-3 text-gray-500 max-w-[200px] truncate">{r.gap_finding || '-'}</td>
                        <td className="p-3 text-gray-500 max-w-[200px] truncate">{r.gap_action || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-400 font-medium">갭 분석 데이터가 없습니다.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'comparison' && (
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4">연도별 종합 비교</h3>
            {comparisonData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData.map(d => ({ ...d, year: String(d.year) }))} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="avg_score" stroke="#3B82F6" strokeWidth={2} name="평균 준수 점수" dot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">비교 데이터가 없습니다.</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparisonData.map((d: any) => (
              <div key={d.year} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
                <p className="text-xs text-gray-500">{d.year}년</p>
                <p className="text-3xl font-bold mt-1" style={{ color: d.avg_score < 60 ? '#EF4444' : d.avg_score < 80 ? '#F59E0B' : '#10B981' }}>{d.avg_score}점</p>
                <p className="text-xs text-gray-400 mt-1">준수: {d.compliant_count}/{d.total_count}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'list' && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100"><h3 className="text-sm font-bold text-gray-900">보고서 목록</h3></div>
          {reportList.length === 0 ? (
            <div className="p-12 text-center">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto text-gray-300 mb-4">
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>
              </svg>
              <p className="text-gray-400 font-medium">생성된 보고서가 없습니다.</p>
              <p className="text-xs text-gray-400 mt-1">서버 진단을 실행하면 보고서가 자동 생성됩니다.</p>
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-4 text-left">제목</th><th className="p-4">자산</th><th className="p-4">형식</th><th className="p-4">다운로드</th><th className="p-4 text-right">생성일</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {reportList.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/40">
                    <td className="p-4 font-medium text-gray-900">{r.title}</td>
                    <td className="p-4 text-center text-gray-500">{r.asset_name || '-'}</td>
                    <td className="p-4 text-center"><span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{r.format}</span></td>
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

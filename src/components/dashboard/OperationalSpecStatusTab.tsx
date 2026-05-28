'use client';

import { useEffect, useState } from 'react';

interface OperationalSpec {
  id: string;
  controlId: string;
  controlTitle: string;
  controlDomain: string;
  controlArea: string;
  isOperating: boolean;
  certificationType?: string;
  operatingStatus?: string;
  relatedDocuments?: string;
  recordHistory?: string;
  status: string;
  complianceStatus: string;
  updatedAt: string;
}

const CERT_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  KISA: { bg: 'bg-cyan-500/10', text: 'text-cyan-400' },
  ISO27001: { bg: 'bg-blue-500/10', text: 'text-blue-400' },
  ISMS_P: { bg: 'bg-purple-500/10', text: 'text-purple-400' },
};

const OPERATING_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  '운영중': { bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  '준비중': { bg: 'bg-amber-500/10', text: 'text-amber-400' },
  '중지': { bg: 'bg-red-500/10', text: 'text-red-400' },
};

function formatDate(dateStr?: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ko-KR');
}

export default function OperationalSpecStatusTab() {
  const [specs, setSpecs] = useState<OperationalSpec[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSpecs() {
      try {
        const res = await fetch('/api/ismsspec');
        if (res.ok) {
          const data = await res.json();
          setSpecs(data.specs || []);
        } else {
          setError('데이터를 불러오는데 실패했습니다.');
        }
      } catch {
        setError('서버 연결 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    }
    fetchSpecs();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="inline-block w-10 h-10 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
        <p className="text-slate-400 mt-4 text-sm ml-3">데이터를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">운영명세서 현황</h2>
          <p className="text-xs text-slate-400 mt-1">ISMS-P 통제항목별 운영명세서 현황을 확인할 수 있습니다.</p>
        </div>
        <span className="text-xs text-slate-500 font-mono">총 {specs.length}건</span>
      </div>

      {specs.length === 0 ? (
        <div className="bg-[--bg-base] border border-[--border-primary] rounded-xl p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-cyan-500/10 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-white mb-2">운영명세서가 없습니다</h3>
          <p className="text-slate-400 text-sm">체크리스트를 작성하면 운영명세서가 자동으로 생성됩니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {specs.map((spec) => {
            const certColor = CERT_TYPE_COLORS[spec.certificationType || ''] || { bg: 'bg-slate-500/10', text: 'text-slate-400' };
            const statusColor = OPERATING_STATUS_COLORS[spec.operatingStatus || ''] || { bg: 'bg-slate-500/10', text: 'text-slate-400' };

            return (
              <div key={spec.id} className="bg-[--bg-base] rounded-xl p-5 border border-[--border-primary] hover:border-cyan-500/30 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">{spec.controlDomain}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-[10px] text-slate-500">{spec.controlArea}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-white truncate">{spec.controlTitle}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">통제코드: {spec.controlId}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${spec.isOperating ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'}`}>
                    {spec.isOperating ? '운영중' : '미운영'}
                  </span>
                </div>

                <div className="space-y-3">
                  {/* ① 운영여부 */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/40 rounded-lg">
                    <span className="text-[11px] text-slate-400">① 운영여부</span>
                    <span className={`text-xs font-semibold ${spec.isOperating ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {spec.isOperating ? 'YES' : 'NO'}
                    </span>
                  </div>

                  {/* ② 인증구분 */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/40 rounded-lg">
                    <span className="text-[11px] text-slate-400">② 인증구분</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${certColor.bg} ${certColor.text}`}>
                      {spec.certificationType || '-'}
                    </span>
                  </div>

                  {/* ③ 운영현황 */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/40 rounded-lg">
                    <span className="text-[11px] text-slate-400">③ 운영현황</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${statusColor.bg} ${statusColor.text}`}>
                      {spec.operatingStatus || '-'}
                    </span>
                  </div>

                  {/* ④ 관련문서 */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/40 rounded-lg">
                    <span className="text-[11px] text-slate-400">④ 관련문서</span>
                    {spec.relatedDocuments ? (
                      <a href={spec.relatedDocuments} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-400 hover:text-cyan-300 underline">
                        문서보기
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500">-</span>
                    )}
                  </div>

                  {/* ⑤ 기록 */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/40 rounded-lg">
                    <span className="text-[11px] text-slate-400">⑤ 기록</span>
                    <span className="text-[10px] text-slate-500">{formatDate(spec.recordHistory || spec.updatedAt)}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    spec.complianceStatus === 'compliant' ? 'bg-emerald-500/10 text-emerald-400' :
                    spec.complianceStatus === 'partial' ? 'bg-amber-500/10 text-amber-400' :
                    'bg-slate-500/10 text-slate-400'
                  }`}>
                    {spec.complianceStatus === 'compliant' ? '준수' :
                     spec.complianceStatus === 'partial' ? '부분준수' : '미준수'}
                  </span>
                  <span className="text-[10px] text-slate-600">최종수정: {formatDate(spec.updatedAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

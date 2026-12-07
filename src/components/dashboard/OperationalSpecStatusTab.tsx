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
  KISA: { bg: 'border border-white/25', text: 'text-white/70' },
  ISO27001: { bg: 'border border-white/15', text: 'text-white/50' },
  ISMS_P: { bg: 'border border-white/10', text: 'text-white/35' },
};

const OPERATING_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  '운영중': { bg: 'border border-emerald-500/30', text: 'text-emerald-400' },
  '준비중': { bg: 'border border-amber-500/30', text: 'text-amber-400' },
  '중지': { bg: 'border border-[#e5484d]/40', text: 'text-[#f87171]' },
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
        <div className="inline-block h-8 w-8 animate-spin rounded-full border border-white/30 border-t-transparent" />
        <p className="ml-3 text-sm text-white/35">데이터를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-[#f87171]">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 break-keep">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium tracking-[-0.01em] text-[#ededef]">운영명세서 현황</h2>
          <p className="mt-1 text-xs text-white/35">ISMS-P 통제항목별 운영명세서 현황을 확인할 수 있습니다.</p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/30">총 {specs.length}건</span>
      </div>

      {specs.length === 0 ? (
        <div className="border border-white/[0.08] bg-[#111114] p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center">
            <svg className="h-8 w-8 text-white/20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <h3 className="mb-2 text-lg font-medium text-[#ededef]">운영명세서가 없습니다</h3>
          <p className="text-sm text-white/35">체크리스트를 작성하면 운영명세서가 자동으로 생성됩니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {specs.map((spec) => {
            const certColor = CERT_TYPE_COLORS[spec.certificationType || ''] || { bg: 'border border-white/10', text: 'text-white/35' };
            const statusColor = OPERATING_STATUS_COLORS[spec.operatingStatus || ''] || { bg: 'border border-white/10', text: 'text-white/35' };

            return (
              <div key={spec.id} className="border border-white/[0.08] bg-[#111114] p-5 transition-colors duration-300 hover:border-white/25">
                <div className="mb-4 flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">{spec.controlDomain}</span>
                      <span className="text-white/20">·</span>
                      <span className="font-mono text-[9px] text-white/30">{spec.controlArea}</span>
                    </div>
                    <h3 className="truncate text-sm font-medium text-[#ededef]">{spec.controlTitle}</h3>
                    <p className="mt-0.5 font-mono text-[10px] text-white/30">통제코드: {spec.controlId}</p>
                  </div>
                  <span className={`border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${spec.isOperating ? 'border-emerald-500/30 text-emerald-400' : 'border-white/10 text-white/30'}`}>
                    {spec.isOperating ? '운영중' : '미운영'}
                  </span>
                </div>

                <div className="space-y-2">
                  {/* ① 운영여부 */}
                  <div className="flex items-center justify-between border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <span className="text-[11px] text-white/35">① 운영여부</span>
                    <span className={`font-mono text-xs ${spec.isOperating ? 'text-emerald-400' : 'text-white/30'}`}>
                      {spec.isOperating ? 'YES' : 'NO'}
                    </span>
                  </div>

                  {/* ② 인증구분 */}
                  <div className="flex items-center justify-between border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <span className="text-[11px] text-white/35">② 인증구분</span>
                    <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${certColor.bg} ${certColor.text}`}>
                      {spec.certificationType || '-'}
                    </span>
                  </div>

                  {/* ③ 운영현황 */}
                  <div className="flex items-center justify-between border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <span className="text-[11px] text-white/35">③ 운영현황</span>
                    <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${statusColor.bg} ${statusColor.text}`}>
                      {spec.operatingStatus || '-'}
                    </span>
                  </div>

                  {/* ④ 관련문서 */}
                  <div className="flex items-center justify-between border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <span className="text-[11px] text-white/35">④ 관련문서</span>
                    {spec.relatedDocuments ? (
                      <a href={spec.relatedDocuments} target="_blank" rel="noopener noreferrer" className="text-xs text-white/60 underline transition-colors duration-300 hover:text-white">
                        문서보기
                      </a>
                    ) : (
                      <span className="text-xs text-white/25">-</span>
                    )}
                  </div>

                  {/* ⑤ 기록 */}
                  <div className="flex items-center justify-between border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <span className="text-[11px] text-white/35">⑤ 기록</span>
                    <span className="font-mono text-[10px] text-white/25">{formatDate(spec.recordHistory || spec.updatedAt)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3">
                  <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${
                    spec.complianceStatus === 'compliant' ? 'border border-emerald-500/30 text-emerald-400' :
                    spec.complianceStatus === 'partial' ? 'border border-amber-500/30 text-amber-400' :
                    'border border-white/10 text-white/30'
                  }`}>
                    {spec.complianceStatus === 'compliant' ? '준수' :
                     spec.complianceStatus === 'partial' ? '부분준수' : '미준수'}
                  </span>
                  <span className="font-mono text-[10px] text-white/20">최종수정: {formatDate(spec.updatedAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

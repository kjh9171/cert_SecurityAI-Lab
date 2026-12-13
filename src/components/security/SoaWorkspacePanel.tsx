'use client';

import { useMemo, useState } from 'react';
import { ClipboardList, Filter } from 'lucide-react';
import { useServerChecklist } from './useServerChecklist';
import { readinessOf } from '@/lib/security-converters';
import { IsmsPill, Panel, ScoreBar, SectionHeader } from './ui';

type View = 'soa' | 'gap';

export function SoaWorkspacePanel() {
  const { state, metrics, items: checklist, serverMode, updateChecklist } = useServerChecklist();
  const [view, setView] = useState<View>('soa');
  const [assetFilter, setAssetFilter] = useState('ALL');

  const assetMap = useMemo(() => new Map(state.assets.map((asset) => [asset.id, asset])), [state.assets]);

  const scopedItems = useMemo(
    () =>
      checklist
        .filter((item) => item.tenantId === state.tenant.tenantId)
        .filter(
          (item) =>
            assetFilter === 'ALL' || item.assetIds.length === 0 || item.assetIds.includes(assetFilter),
        ),
    [assetFilter, checklist, state.tenant.tenantId],
  );

  const rows = useMemo(
    () => (view === 'gap' ? scopedItems.filter((item) => item.status === 'N' || item.status === 'P') : scopedItems),
    [scopedItems, view],
  );

  const counts = useMemo(
    () => ({
      applicable: scopedItems.filter((item) => item.status !== 'NA').length,
      notApplicable: scopedItems.filter((item) => item.status === 'NA').length,
      gaps: scopedItems.filter((item) => item.status === 'N' || item.status === 'P').length,
      planned: scopedItems.filter((item) => item.actionPlan.trim().length > 0).length,
    }),
    [scopedItems],
  );

  const scopedReadiness = serverMode
    ? readinessOf(scopedItems)
    : assetFilter === 'ALL'
      ? metrics.ismsReadiness
      : metrics.assetReadiness.find((row) => row.asset.id === assetFilter)?.readiness ?? 0;

  return (
    <Panel>
      <SectionHeader
        eyebrow="GAP ANALYSIS & SOA"
        title="갭 분석 · 운영명세서"
        description="체크리스트 결과와 자동 연동되는 적용성 선언서입니다. 미이행·부분이행 항목에 보완 대책을 수립하세요."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={assetFilter}
              onChange={(event) => setAssetFilter(event.target.value)}
              className="h-8 rounded-md border border-default bg-white px-2 text-[12px] text-secondary outline-none focus:border-emerald-500"
            >
              <option value="ALL">전체 자산</option>
              {state.assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.hostname}
                </option>
              ))}
            </select>
            <div className="flex rounded-md border border-default p-0.5">
              <button
                type="button"
                onClick={() => setView('soa')}
                className={`rounded px-2.5 py-1.5 text-[12px] font-medium ${
                  view === 'soa' ? 'bg-emerald-600 text-white' : 'text-secondary hover:bg-elevated'
                }`}
              >
                SoA
              </button>
              <button
                type="button"
                onClick={() => setView('gap')}
                className={`rounded px-2.5 py-1.5 text-[12px] font-medium ${
                  view === 'gap' ? 'bg-emerald-600 text-white' : 'text-secondary hover:bg-elevated'
                }`}
              >
                갭 분석 {counts.gaps > 0 ? `(${counts.gaps})` : ''}
              </button>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2 border-b bg-hover px-4 py-3 sm:grid-cols-4">
        <div className="rounded-md border border-default bg-base px-3 py-2">
          <p className="text-[12px] uppercase tracking-[0.08em] text-accent">적용 대상</p>
          <p className="mt-0.5 text-[16px] font-semibold text-primary">{counts.applicable}</p>
        </div>
        <div className="rounded-md border border-default bg-base px-3 py-2">
          <p className="text-[12px] uppercase tracking-[0.08em] text-accent">N/A</p>
          <p className="mt-0.5 text-[16px] font-semibold text-primary">{counts.notApplicable}</p>
        </div>
        <div className="rounded-md border border-default bg-base px-3 py-2">
          <p className="text-[12px] uppercase tracking-[0.08em] text-accent">갭</p>
          <p className="mt-0.5 text-[16px] font-semibold text-red-600">{counts.gaps}</p>
        </div>
        <div className="rounded-md border border-default bg-base px-3 py-2">
          <p className="text-[12px] uppercase tracking-[0.08em] text-accent">대책 수립</p>
          <p className="mt-0.5 text-[16px] font-semibold text-emerald-700">{counts.planned}</p>
        </div>
      </div>

      <div className="px-4 py-3">
        <ScoreBar
          score={scopedReadiness}
          label={
            serverMode || assetFilter === 'ALL'
              ? 'ISMS-P 이행률 (N/A 제외)'
              : `${assetMap.get(assetFilter)?.hostname ?? '자산'} 기준 ISMS-P 이행률`
          }
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-[12px]">
          <thead className="bg-base font-mono text-[12px] uppercase tracking-[0.08em] text-secondary">
            <tr>
              <th className="px-3 py-2 font-medium">통제번호</th>
              <th className="px-3 py-2 font-medium">통제항목</th>
              <th className="px-3 py-2 font-medium">상태</th>
              <th className="px-3 py-2 font-medium">적용성 / 사유</th>
              <th className="px-3 py-2 font-medium">보완 대책 (Action Plan)</th>
              <th className="px-3 py-2 font-medium">담당자</th>
            </tr>
          </thead>
          <tbody className="divide-y bg-elevated">
            {rows.map((item) => (
              <tr key={item.id} className="align-top hover:bg-base">
                <td className="whitespace-nowrap px-3 py-3 font-mono text-[12px] font-semibold text-secondary">{item.controlNo}</td>
                <td className="max-w-[220px] px-3 py-3">
                  <p className="font-medium text-primary">{item.title}</p>
                  <p className="mt-0.5 text-[12px] leading-4 text-accent">{item.domain}</p>
                  {item.assetIds.length > 0 && (
                    <p className="mt-0.5 text-[12px] leading-4 text-sky-700">
                      {item.assetIds.map((assetId) => assetMap.get(assetId)?.hostname ?? assetId).join(' · ')}
                    </p>
                  )}
                </td>
                <td className="px-3 py-3"><IsmsPill status={item.status} /></td>
                <td className="px-3 py-3">
                  <span className={`inline-flex rounded border px-1.5 py-0.5 font-mono text-[12px] ${
                    item.status === 'NA'
                      ? 'border-slate-200 bg-slate-50 text-slate-600'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}>
                    {item.status === 'NA' ? '미적용' : '적용'}
                  </span>
                  <input
                    value={item.soaJustification}
                    onChange={(event) => updateChecklist(item.id, { soaJustification: event.target.value })}
                    placeholder="적용/미적용 사유"
                    className="mt-1 h-7 w-full min-w-[150px] rounded border border-default bg-white px-1.5 text-[12px] text-primary outline-none placeholder:border-hover focus:border-emerald-500"
                  />
                </td>
                <td className="px-3 py-3">
                  <textarea
                    value={item.actionPlan}
                    onChange={(event) => updateChecklist(item.id, { actionPlan: event.target.value })}
                    rows={2}
                    placeholder="보완 대책, 일정, 목표 수준"
                    className="w-full min-w-[240px] rounded border border-default bg-white px-1.5 py-1 text-[12px] leading-4 text-primary outline-none placeholder:border-hover focus:border-emerald-500"
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    value={item.owner}
                    onChange={(event) => updateChecklist(item.id, { owner: event.target.value })}
                    placeholder="담당자"
                    className="h-7 w-full min-w-[80px] rounded border border-default bg-white px-1.5 text-[12px] text-primary outline-none placeholder:border-hover focus:border-emerald-500"
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center">
                  <ClipboardList className="mx-auto h-8 w-8 border-hover" />
                  <p className="mt-2 text-[12px] text-accent">
                    {view === 'gap' ? '미이행·부분이행 항목이 없습니다.' : '표시할 통제항목이 없습니다.'}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2 border-t bg-hover px-4 py-2.5 text-[12px] text-accent">
        <Filter className="h-3 w-3" />
        {view === 'gap' ? '미이행(N)·부분이행(P)만 표시 중' : '전체 통제항목 표시 중'} · 변경 사항은 자동 저장됩니다.
      </div>
    </Panel>
  );
}

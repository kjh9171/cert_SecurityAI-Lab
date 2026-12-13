'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { ClipboardCheck, Search } from 'lucide-react';
import { useServerChecklist } from './useServerChecklist';
import { ISMS_DOMAINS } from '@/data/ismsControls';
import { ISMS_STATUS_LABEL } from '@/lib/security-utils';
import { readinessOf } from '@/lib/security-converters';
import type { IsmsDomain, IsmsStatus } from '@/types/security';
import { IsmsPill, Panel, ScoreBar, SectionHeader } from './ui';

const STATUS_BUTTONS: IsmsStatus[] = ['Y', 'P', 'N', 'NA'];

const STATUS_ACTIVE: Record<IsmsStatus, string> = {
  Y: 'border-emerald-300 bg-emerald-50 text-emerald-700',
  P: 'border-amber-300 bg-amber-50 text-amber-700',
  N: 'border-red-300 bg-red-50 text-red-700',
  NA: 'border-slate-300 bg-slate-100 text-slate-600',
};

export function IsmsChecklistPanel() {
  const { state, metrics, actions, items: checklist, serverMode, updateChecklist } = useServerChecklist();
  const [domainFilter, setDomainFilter] = useState<'ALL' | IsmsDomain>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | IsmsStatus>('ALL');
  const [assetFilter, setAssetFilter] = useState('ALL');
  const [query, setQuery] = useState('');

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

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return scopedItems
      .filter((item) => domainFilter === 'ALL' || item.domain === domainFilter)
      .filter((item) => statusFilter === 'ALL' || item.status === statusFilter)
      .filter((item) =>
        !normalized ? true : `${item.controlNo} ${item.title} ${item.question}`.toLowerCase().includes(normalized),
      );
  }, [domainFilter, query, scopedItems, statusFilter]);

  const counts = useMemo(() => {
    const base: Record<IsmsStatus, number> = { Y: 0, P: 0, N: 0, NA: 0 };
    for (const item of scopedItems) base[item.status] += 1;
    return base;
  }, [scopedItems]);

  const scopedGaps = scopedItems.filter((item) => item.status === 'N' || item.status === 'P');
  const selectedAssetReadiness = serverMode ? undefined : metrics.assetReadiness.find((row) => row.asset.id === assetFilter);
  const panelReadiness = serverMode ? readinessOf(scopedItems) : (selectedAssetReadiness?.readiness ?? metrics.ismsReadiness);

  return (
    <Panel>
      <SectionHeader
        eyebrow="ISMS-P SELF ASSESSMENT"
        title="ISMS-P 자가진단 체크리스트"
        description="인증기준별 이행 상태와 증적, 담당자를 기록합니다. N/A는 이행률 분모에서 제외됩니다."
        actions={
          <div className="flex items-center gap-2 text-[12px]">
            <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-emerald-700">Y {counts.Y}</span>
            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-amber-700">P {counts.P}</span>
            <span className="rounded border border-red-200 bg-red-50 px-2 py-1 text-red-700">N {counts.N}</span>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-600">N/A {counts.NA}</span>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 border-b bg-hover px-4 py-3 sm:grid-cols-[220px_1fr]">
        <div className="rounded-md border border-default bg-base p-2.5">
          <ScoreBar
            score={panelReadiness}
            label={selectedAssetReadiness ? `${selectedAssetReadiness.asset.hostname} 이행률` : 'ISMS-P 이행률'}
          />
          <p className="mt-2 text-[12px] leading-4 text-secondary">
            미이행·부분이행 <span className="font-semibold text-primary">{scopedGaps.length}건</span>
            {selectedAssetReadiness ? ` · 연결 통제 ${selectedAssetReadiness.linkedControls}건` : ''}
          </p>
        </div>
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
          <select
            value={domainFilter}
            onChange={(event) => setDomainFilter(event.target.value as 'ALL' | IsmsDomain)}
            className="h-8 rounded-md border border-default bg-white px-2 text-[12px] text-secondary outline-none focus:border-emerald-500"
          >
            <option value="ALL">전체 영역</option>
            {ISMS_DOMAINS.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'ALL' | IsmsStatus)}
            className="h-8 rounded-md border border-default bg-white px-2 text-[12px] text-secondary outline-none focus:border-emerald-500"
          >
            <option value="ALL">전체 상태</option>
            {STATUS_BUTTONS.map((status) => (
              <option key={status} value={status}>
                {ISMS_STATUS_LABEL[status]}
              </option>
            ))}
          </select>
          <div className="relative ml-auto w-full sm:w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-accent" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="통제번호·항목 검색"
              className="h-8 w-full rounded-md border border-default bg-white pl-8 pr-2 text-[12px] text-primary outline-none placeholder:border-hover focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      <div className="divide-y bg-elevated">
        {filtered.map((item) => (
          <div key={item.id} className="px-4 py-3 hover:bg-base">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-default bg-white px-1.5 py-0.5 font-mono text-[12px] font-semibold text-secondary">
                    {item.controlNo}
                  </span>
                  <span className="text-[12px] font-semibold text-primary">{item.title}</span>
                  <span className="rounded bg-elevated px-1.5 py-0.5 text-[12px] text-secondary">{item.domain}</span>
                  <IsmsPill status={item.status} />
                </div>
                <p className="mt-1 break-keep text-[12px] leading-5 text-secondary">{item.question}</p>

                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {item.assetIds.map((assetId) => (
                    <span
                      key={assetId}
                      className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[12px] text-sky-700"
                    >
                      {assetMap.get(assetId)?.hostname ?? assetId}
                    </span>
                  ))}
                  {assetFilter !== 'ALL' && !serverMode ? (
                    <button
                      type="button"
                      onClick={() => {
                        const linked = item.assetIds.includes(assetFilter);
                        actions.setChecklistAssets(
                          item.id,
                          linked
                            ? item.assetIds.filter((assetId) => assetId !== assetFilter)
                            : [...item.assetIds, assetFilter],
                        );
                      }}
                      className={`rounded border px-1.5 py-0.5 text-[12px] font-medium ${
                        item.assetIds.includes(assetFilter)
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-default text-secondary hover:border-emerald-300 hover:text-emerald-700'
                      }`}
                    >
                      {item.assetIds.includes(assetFilter) ? '이 자산 연결됨' : '이 자산에 연결'}
                    </button>
                  ) : (
                    <span className="text-[12px] text-accent">자산을 선택하면 통제항목을 연결할 수 있습니다.</span>
                  )}
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  <label className="block">
                    <span className="mb-0.5 block text-[12px] uppercase tracking-[0.08em] text-accent">증적 메모 / URL</span>
                    <input
                      value={item.evidenceMemo}
                      onChange={(event) => updateChecklist(item.id, { evidenceMemo: event.target.value })}
                      placeholder="정책서 URL, 파일명, 확인일"
                      className="h-8 w-full rounded-md border border-default bg-white px-2 text-[12px] text-primary outline-none placeholder:border-hover focus:border-emerald-500"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-0.5 block text-[12px] uppercase tracking-[0.08em] text-accent">담당자</span>
                    <input
                      value={item.owner}
                      onChange={(event) => updateChecklist(item.id, { owner: event.target.value })}
                      placeholder="CISO, 인프라팀..."
                      className="h-8 w-full rounded-md border border-default bg-white px-2 text-[12px] text-primary outline-none placeholder:border-hover focus:border-emerald-500"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-0.5 block text-[12px] uppercase tracking-[0.08em] text-accent">위험 점수 (1~5)</span>
                    <select
                      value={item.riskScore}
                      disabled={serverMode}
                      title={serverMode ? '서버 모드에서는 위험 점수가 상태로부터 산정됩니다.' : undefined}
                      onChange={(event) => updateChecklist(item.id, { riskScore: Number(event.target.value) })}
                      className="h-8 w-full rounded-md border border-default bg-white px-1.5 text-[12px] text-primary outline-none focus:border-emerald-500"
                    >
                      {[1, 2, 3, 4, 5].map((score) => (
                        <option key={score} value={score}>
                          {score}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className="mb-0.5 block text-[12px] uppercase tracking-[0.08em] text-accent">이행 상태</span>
                    <div className="flex gap-1">
                      {STATUS_BUTTONS.map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => {
                            updateChecklist(item.id, { status });
                            toast(`${item.controlNo} → ${ISMS_STATUS_LABEL[status]}`, { icon: '✓' });
                          }}
                          className={`h-8 min-w-[38px] rounded-md border px-1.5 font-mono text-[12px] font-medium transition-colors ${
                            item.status === status
                              ? STATUS_ACTIVE[status]
                              : 'border-default bg-white text-accent hover:border-hover hover:text-secondary'
                          }`}
                        >
                          {status === 'NA' ? 'N/A' : status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center py-12 text-center">
            <ClipboardCheck className="h-8 w-8 border-hover" />
            <p className="mt-2 text-[12px] text-accent">조건에 맞는 통제항목이 없습니다.</p>
          </div>
        )}
      </div>
    </Panel>
  );
}

'use client';
import { useState, useEffect } from 'react';
import { useRouter } from '@/lib/router-navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Badge } from '@/app/(app)/ui/Badge';

interface ControlItem {
  code: string;
  title: string;
  objective: string | null;
  description: string | null;
  requirement: string | null;
  keyChecks: string | null;
  order: number;
}

interface AreaGroup {
  area: string;
  items: ControlItem[];
}

interface DomainGroup {
  domain: string;
  areas: AreaGroup[];
}

interface SpecStatus {
  [controlId: string]: {
    status: string | null;
    gapStatus: string | null;
    gapScore: number | null;
  };
}

const DOMAIN_LABELS: Record<string, string> = {
  'management': '관리체계',
  'protection': '보호대책',
  'physical': '물리적 보안',
  'personal': '개인정보 보호',
};

const STATUS_BADGE: Record<string, { label: string; color: string }> = {
  approved: { label: '승인', color: 'low' },
  submitted: { label: '검토대기', color: 'medium' },
  reviewing: { label: '검토중', color: 'medium' },
  draft: { label: '임시저장', color: 'neutral' },
  rejected: { label: '반려', color: 'critical' },
};

const GAP_BADGE: Record<string, { label: string; color: string }> = {
  compliant: { label: '적합', color: 'low' },
  partial: { label: '부분이행', color: 'medium' },
  non_compliant: { label: '미이행', color: 'critical' },
  not_applicable: { label: '해당없음', color: 'neutral' },
  pending: { label: '분석전', color: 'neutral' },
};

function getStatusBadge(status: string | null) {
  return STATUS_BADGE[status || ''] || { label: '작성전', color: 'neutral' };
}

function getGapBadge(gapStatus: string | null) {
  return GAP_BADGE[gapStatus || ''] || { label: '분석전', color: 'neutral' };
}

export default function ISMSSpecTree() {
  const router = useRouter();
  const [tree, setTree] = useState<DomainGroup[]>([]);
  const [flatControls, setFlatControls] = useState<ControlItem[]>([]);
  const [specStatuses, setSpecStatuses] = useState<SpecStatus>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/isms/controls?format=tree');
        const data = await res.json();
        if (data.tree) {
          setTree(data.tree);
          // Auto-expand first domain
          if (data.tree.length > 0) {
            setExpandedDomains(new Set([data.tree[0].domain]));
          }
        }
        if (data.controls) {
          setFlatControls(data.controls);
        }
      } catch (err) {
        console.error('Failed to fetch controls:', err);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    async function fetchSpecStatuses() {
      if (flatControls.length === 0) return;
      try {
        const res = await fetch('/api/ismsspec', { cache: 'no-store' });
        const data = await res.json();
        if (data.specs) {
          const statusMap: SpecStatus = {};
          for (const spec of data.specs) {
            statusMap[spec.controlId] = {
              status: spec.status,
              gapStatus: spec.gapStatus,
              gapScore: spec.gapScore,
            };
          }
          setSpecStatuses(statusMap);
        }
      } catch (err) {
        console.error('Failed to fetch spec statuses:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSpecStatuses();
  }, [flatControls]);

  const toggleDomain = (domain: string) => {
    setExpandedDomains(prev => {
      const next = new Set(prev);
      if (next.has(domain)) next.delete(domain);
      else next.add(domain);
      return next;
    });
  };

  const filteredTree = tree
    .map(domain => ({
      ...domain,
      areas: domain.areas
        .map(area => ({
          ...area,
          items: area.items.filter(item => {
            if (search && !item.title.includes(search) && !item.code.includes(search)) return false;
            const spec = specStatuses[item.code];
            if (filterStatus !== 'all') {
              const currentStatus = spec?.gapStatus || spec?.status || 'pending';
              if (currentStatus !== filterStatus) return false;
            }
            return true;
          }),
        }))
        .filter(area => area.items.length > 0),
    }))
    .filter(domain => domain.areas.length > 0);

  const totalControls = flatControls.length;
  const writtenCount = Object.keys(specStatuses).length;
  const gapAnalyzed = Object.values(specStatuses).filter(s => s.gapStatus).length;

  return (
    <div>
      {/* Header */}
      <div className="border-b border-[#e2e8f0] pb-5">
        <p className="mb-2 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-[#737373]">
          <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
          ISMS-P
        </p>
        <h1 className="break-keep text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a] lg:text-[1.85rem]">ISMS-P 인증기준 관리</h1>
        <p className="mt-2 break-keep text-[13px] leading-relaxed text-[#6b6b6b]">ISMS-P 80개 인증기준 항목에 대한 운영명세서 및 갭분석 현황</p>
      </div>

      {/* Stats */}
      <div className="py-5">
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card size="sm">
            <div className="text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{totalControls}</div>
            <div className="mt-2 font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">전체 항목</div>
          </Card>
          <Card size="sm">
            <div className="text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#4a4a4a]">{writtenCount}</div>
            <div className="mt-2 font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">작성 완료</div>
          </Card>
          <Card size="sm">
            <div className="text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-emerald-600/90">{gapAnalyzed}</div>
            <div className="mt-2 font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">갭분석 완료</div>
          </Card>
          <Card size="sm">
            <div className="text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{totalControls - writtenCount}</div>
            <div className="mt-2 font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">미작성</div>
          </Card>
        </div>

        {/* Search & Filter */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            placeholder="항목 코드 또는 제목 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 border border-[#e2e8f0] bg-transparent px-4 py-2 text-[12px] text-[#3a3a3a] placeholder:text-[#929292] focus:border-[#10b981] focus:outline-none"
          />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#555555] focus:border-[#10b981] focus:outline-none"
          >
            <option value="all">전체 상태</option>
            <option value="draft">임시저장</option>
            <option value="submitted">검토대기</option>
            <option value="approved">승인</option>
            <option value="rejected">반려</option>
            <option value="compliant">갭:적합</option>
            <option value="partial">갭:부분이행</option>
            <option value="non_compliant">갭:미이행</option>
            <option value="pending">미분석</option>
          </select>
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-12 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
        )}

        {/* Tree View */}
        {!loading && filteredTree.map(domain => (
          <Card key={domain.domain} size="sm" className="mb-4 overflow-hidden !p-0">
            {/* Domain header */}
            <button
              onClick={() => toggleDomain(domain.domain)}
              className="flex w-full items-center justify-between border-b border-[#e2e8f0] px-5 py-4 text-left transition-colors duration-300 hover:bg-[#fafafa]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={`shrink-0 text-[#888888] transition-transform duration-300 ${expandedDomains.has(domain.domain) ? 'rotate-90' : ''}`}>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
                <h2 className="break-keep text-[14px] font-medium text-[#404040]">
                  {DOMAIN_LABELS[domain.domain] || domain.domain}
                </h2>
              </div>
              <div className="flex shrink-0 gap-2 font-mono text-[12px] uppercase tracking-[0.08em] text-[#929292]">
                <span>{domain.areas.reduce((s, a) => s + a.items.length, 0)}개 항목</span>
              </div>
            </button>

            {/* Areas */}
            {expandedDomains.has(domain.domain) && (
              <div className="divide-y divide-[#f0f0f0]">
                {domain.areas.map(area => (
                  <div key={area.area} className="px-5 py-3">
                    <h3 className="mb-2 break-keep font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">{area.area}</h3>
                    <div className="space-y-1">
                      {area.items.map(item => {
                        const spec = specStatuses[item.code];
                        const statusInfo = getStatusBadge(spec?.status || null);
                        const gapInfo = getGapBadge(spec?.gapStatus || null);
                        return (
                          <button
                            key={item.code}
                            onClick={() => router.push(`/dashboard/ismsspec/${item.code}`)}
                            className="group flex w-full flex-col items-start justify-between gap-2 px-3 py-2 text-left transition-colors duration-300 hover:bg-[#fafafa] sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="w-16 shrink-0 font-mono text-[12px] text-[#929292]">{item.code}</span>
                              <span className="break-keep text-[12px] text-[#555555] transition-colors duration-300 group-hover:text-[#10b981]/80">{item.title}</span>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <Badge variant={statusInfo.color as 'low' | 'medium' | 'critical' | 'neutral'}>
                                {statusInfo.label}
                              </Badge>
                              <Badge variant={gapInfo.color as 'low' | 'medium' | 'critical' | 'neutral'}>
                                {gapInfo.label}
                              </Badge>
                              {spec?.gapScore !== null && spec?.gapScore !== undefined && (
                                <span className={`w-8 text-right font-mono text-[12px] ${
                                  spec.gapScore >= 80 ? 'text-emerald-600/90' :
                                  spec.gapScore >= 40 ? 'text-amber-600/90' :
                                  'text-[#dc2626]'
                                }`}>
                                  {spec.gapScore}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}

        {!loading && filteredTree.length === 0 && (
          <div className="py-12 text-center font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">
            {search ? '검색 결과가 없습니다.' : 'ISMS-P 인증기준 데이터가 없습니다. 시드를 먼저 실행해주세요.'}
          </div>
        )}
      </div>
    </div>
  );
}

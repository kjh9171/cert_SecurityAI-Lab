'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 인증기준 관리</h1>
          <p className="text-sm text-gray-500 mt-1">ISMS-P 80개 인증기준 항목에 대한 운영명세서 및 갭분석 현황</p>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card className="p-4">
            <div className="text-2xl font-bold text-gray-900">{totalControls}</div>
            <div className="text-sm text-gray-500">전체 항목</div>
          </Card>
          <Card className="p-4">
            <div className="text-2xl font-bold text-blue-600">{writtenCount}</div>
            <div className="text-sm text-gray-500">작성 완료</div>
          </Card>
          <Card className="p-4">
            <div className="text-2xl font-bold text-green-600">{gapAnalyzed}</div>
            <div className="text-sm text-gray-500">갭분석 완료</div>
          </Card>
          <Card className="p-4">
            <div className="text-2xl font-bold text-gray-900">{totalControls - writtenCount}</div>
            <div className="text-sm text-gray-500">미작성</div>
          </Card>
        </div>

        {/* Search & Filter */}
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            placeholder="항목 코드 또는 제목 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
          <div className="text-center py-12 text-gray-400">로딩 중...</div>
        )}

        {/* Tree View */}
        {!loading && filteredTree.map(domain => (
          <Card key={domain.domain} className="mb-4 overflow-hidden">
            {/* Domain header */}
            <button
              onClick={() => toggleDomain(domain.domain)}
              className="w-full flex items-center justify-between px-5 py-4 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className={`transform transition-transform ${expandedDomains.has(domain.domain) ? 'rotate-90' : ''}`}>
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
                <h2 className="text-lg font-semibold text-gray-800">
                  {DOMAIN_LABELS[domain.domain] || domain.domain}
                </h2>
              </div>
              <div className="flex gap-2 text-sm text-gray-500">
                <span>{domain.areas.reduce((s, a) => s + a.items.length, 0)}개 항목</span>
              </div>
            </button>

            {/* Areas */}
            {expandedDomains.has(domain.domain) && (
              <div className="divide-y divide-gray-100">
                {domain.areas.map(area => (
                  <div key={area.area} className="px-5 py-3">
                    <h3 className="text-sm font-medium text-gray-600 mb-2">{area.area}</h3>
                    <div className="space-y-1">
                      {area.items.map(item => {
                        const spec = specStatuses[item.code];
                        const statusInfo = getStatusBadge(spec?.status || null);
                        const gapInfo = getGapBadge(spec?.gapStatus || null);
                        return (
                          <button
                            key={item.code}
                            onClick={() => router.push(`/dashboard/ismsspec/${item.code}`)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors text-left group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-xs font-mono text-gray-400 w-16 shrink-0">{item.code}</span>
                              <span className="text-sm text-gray-700 truncate">{item.title}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Badge variant={statusInfo.color as 'low' | 'medium' | 'critical' | 'neutral'}>
                                {statusInfo.label}
                              </Badge>
                              <Badge variant={gapInfo.color as 'low' | 'medium' | 'critical' | 'neutral'}>
                                {gapInfo.label}
                              </Badge>
                              {spec?.gapScore !== null && spec?.gapScore !== undefined && (
                                <span className={`text-xs font-mono w-8 text-right ${
                                  spec.gapScore >= 80 ? 'text-green-600' :
                                  spec.gapScore >= 40 ? 'text-yellow-600' :
                                  'text-red-600'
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
          <div className="text-center py-12 text-gray-400">
            {search ? '검색 결과가 없습니다.' : 'ISMS-P 인증기준 데이터가 없습니다. 시드를 먼저 실행해주세요.'}
          </div>
        )}
      </div>
    </div>
  );
}

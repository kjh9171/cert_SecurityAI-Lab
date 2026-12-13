'use client';

import { useState, useEffect, Fragment, useMemo, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { TenantProfilePanel } from '@/components/security/TenantProfilePanel';
import Link from '@/lib/router-link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { User, ArrowUpRight, ArrowDownRight, Minus, Activity, TrendingUp, TrendingDown, Shield, Search, FileText, BarChart3, CheckCircle, XCircle, Clock, Crown, Lock } from 'lucide-react';

import { Asset, ScanResult, Report, downloadCsv, TYPE_LABELS, TYPE_COLORS, REPORT_TYPE_CONFIG, STATUS_ICONS, scoreColor, getTrend, SkeletonAssetRow, ErrorState, EmptyState, AssetRow, ScanRow, getContentPreview, getScoreFromContent, UserBadge, ReportRow } from './components/rows';
import { TabContentViewProps, TabContentView, KPICardProps, KPICard, FilterBarProps, FilterBar, AssetTableRow, ScanTableRow, GroupedReportViewProps, GroupedReportView, ReportsByTypeView } from './components/widgets';

// ── Main Page ───────────────────────────────────────────────────────────────
export default function MyPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'assets' | 'scans' | 'reports'>('assets');
  
  // Asset tab state
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  
  // Scan tab state
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState<string | null>(null);
  
  // Report tab state
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [expandedReportGroups, setExpandedReportGroups] = useState<Set<string>>(new Set());

  const groupedReports = useMemo(() => {
    const groupsMap = new Map<string, Report[]>();
    reports.forEach(report => {
      const key = report.title;
      if (!groupsMap.has(key)) groupsMap.set(key, []);
      groupsMap.get(key)!.push(report);
    });
    return Array.from(groupsMap.entries())
      .map(([title, items]) => ({ title, items }))
      .sort((a, b) => {
        const aLatest = Math.max(...a.items.map(r => new Date(r.createdAt).getTime()));
        const bLatest = Math.max(...b.items.map(r => new Date(r.createdAt).getTime()));
        return bLatest - aLatest;
      });
  }, [reports]);

  const toggleReportGroup = useCallback((title: string) => {
    setExpandedReportGroups(prev => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }, []);

  // Load assets
  const loadAssets = async () => {
    setAssetsLoading(true);
    setAssetsError(null);
    try {
      const res = await fetch('/api/assets');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '자산 데이터를 불러올 수 없습니다.' }));
        console.error('[Asset Load Error]', error);
        setAssets([]);
        setAssetsError(error.message || '자산 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (error) {
      console.error('[Asset API Network Error]', error);
      setAssets([]);
      setAssetsError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setAssetsLoading(false);
    }
  };

  // Load scans
  const loadScans = async () => {
    setScansLoading(true);
    setScansError(null);
    try {
      const res = await fetch('/api/scan');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '진단 데이터를 불러올 수 없습니다.' }));
        console.error('[Scan Load Error]', error);
        setScans([]);
        setScansError(error.message || '진단 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setScans(data.scans || []);
      }
    } catch (error) {
      console.error('[Scan API Network Error]', error);
      setScans([]);
      setScansError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setScansLoading(false);
    }
  };

  // Load reports
  const loadReports = async () => {
    setReportsLoading(true);
    setReportsError(null);
    try {
      const res = await fetch('/api/reports?includeDetails=true');
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: '보고서 데이터를 불러올 수 없습니다.' }));
        console.error('[Report Load Error]', error);
        setReports([]);
        setReportsError(error.message || '보고서 데이터를 불러오지 못했습니다.');
      } else {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch (error) {
      console.error('[Report API Network Error]', error);
      setReports([]);
      setReportsError('네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.');
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'assets') loadAssets();
    else if (activeTab === 'scans') loadScans();
    else if (activeTab === 'reports') loadReports();
  }, [activeTab]);

  // Filter states
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month' | 'quarter' | 'year'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('createdAt-desc');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [groupBy, setGroupBy] = useState<'none' | 'asset' | 'type'>('none');

  // Filter and sort data
  const filterAndSort = <T extends { createdAt: string; name?: string; title?: string; status?: string; score?: number | null }>(
    data: T[],
    search: string,
    sort: string
  ): T[] => {
    let filtered = data;
    
    // Search filter
    if (search) {
      const lowerSearch = search.toLowerCase();
      filtered = filtered.filter(item => 
        (item.name?.toLowerCase().includes(lowerSearch)) ||
        (item.title?.toLowerCase().includes(lowerSearch)) ||
        (item.status?.toLowerCase().includes(lowerSearch))
      );
    }
    
    // Sort
    const [field, order] = sort.split('-');
    filtered = [...filtered].sort((a, b) => {
      let aVal: unknown = a[field as keyof T];
      let bVal: unknown = b[field as keyof T];
      
      if (field === 'createdAt') {
        aVal = new Date(aVal as string).getTime();
        bVal = new Date(bVal as string).getTime();
      }
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = String(bVal).toLowerCase();
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        if (aVal < bVal) return order === 'asc' ? -1 : 1;
        if (aVal > bVal) return order === 'asc' ? 1 : -1;
        return 0;
      }

      const aNum = Number(aVal);
      const bNum = Number(bVal);
      if (aNum < bNum) return order === 'asc' ? -1 : 1;
      if (aNum > bNum) return order === 'asc' ? 1 : -1;
      return 0;
    });
    
    return filtered;
  };

  const filteredAssets = filterAndSort(assets, searchQuery, sortBy);
  const filteredScans = filterAndSort(scans, searchQuery, sortBy);
  const filteredReports = filterAndSort(reports, searchQuery, sortBy);

  // Tab configuration
  const tabs = [
    { id: 'assets' as const, label: '자산관리', icon: '자산' },
    { id: 'scans' as const, label: '진단현황', icon: '진단' },
    { id: 'reports' as const, label: '보고서', icon: '보고' },
  ];

  // User Profile Section
  const getPlanBadgeVariant = (plan: string) => {
    switch (plan) {
      case 'ENTERPRISE': return 'low';
      case 'PRO': return 'medium';
      case 'FREE': return 'neutral';
      default: return 'neutral';
    }
  };

  const getPlanLabel = (plan: string) => {
    switch (plan) {
      case 'ENTERPRISE': return '엔터프라이즈';
      case 'PRO': return '프로';
      case 'FREE': return '무료';
      default: return plan;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN': return '관리자';
      case 'MANAGER': return '매니저';
      case 'USER': return '사용자';
      default: return role;
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 break-keep">
      <PageHeader
        eyebrow="MY PAGE"
        title={session?.user?.name || '내 페이지'}
        description="자산, 진단, 보고서를 한 곳에서 관리하세요."
        items={[{ label: '대시보드' }, { label: '내 페이지' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {session?.user?.plan && (
              <Badge variant={getPlanBadgeVariant(session.user.plan)} className="text-xs">
                {getPlanLabel(session.user.plan)}
              </Badge>
            )}
            {session?.user?.role && (
              <Badge variant="neutral" className="text-xs bg-hover text-secondary">
                {getRoleLabel(session.user.role)}
              </Badge>
            )}
            {session?.user?.mustChangePassword && (
              <Badge variant="high" className="text-xs">비밀번호 변경 필요</Badge>
            )}
          </div>
        }
      />

      <TenantProfilePanel />

      {/* Dashboard Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KPICard
          title="총 자산"
          value={assets.length}
          subtitle="등록됨"
          icon={<Shield className="text-xl text-secondary" />}
          bg="bg-base"
          border="border-hover"
          trend={getTrend(assets.length, Math.max(0, assets.length - 1))}
        />
        <KPICard
          title="진단 상태"
          value={scans.filter(s => s.status === 'completed').length}
          subtitle={scans.length > 0 ? `${scans.filter(s => s.status === 'completed').length}/${scans.length} 완료` : '없음'}
          icon={<Activity className="text-xl text-emerald-600" />}
          bg="bg-base"
          border="border-hover"
          trend={getTrend(scans.filter(s => s.status === 'completed').length, Math.max(0, scans.filter(s => s.status === 'completed').length - 1))}
        />
        <KPICard
          title="보고서"
          value={reports.length}
          subtitle={`${reports.filter(r => r.status === 'published').length}개 게시됨`}
          icon={<FileText className="text-xl text-secondary" />}
          bg="bg-base"
          border="border-hover"
          trend={getTrend(reports.length, Math.max(0, reports.length - 1))}
        />
        <KPICard
          title="보안 점수"
          value={scans.length > 0 ? Math.round(scans.filter(s => s.score).reduce((sum, s) => sum + (s.score || 0), 0) / scans.filter(s => s.score).length) : 0}
          subtitle="평균 점수"
          icon={<BarChart3 className="text-xl text-amber-600" />}
          bg="bg-base"
          border="border-hover"
          trend={getTrend(
            scans.length > 0 ? Math.round(scans.filter(s => s.score).reduce((sum, s) => sum + (s.score || 0), 0) / scans.filter(s => s.score).length) : 0,
            Math.max(0, scans.length > 0 ? Math.round(scans.filter(s => s.score).reduce((sum, s) => sum + (s.score || 0), 0) / scans.filter(s => s.score).length) : 0 - 5)
          )}
        />
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
        <Link href="/assets">
          <Button className="h-11 w-full touch-manipulation text-sm font-medium sm:h-12 sm:text-base">
            <Shield className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">자산 관리</span>
            <span className="sm:hidden">자산</span>
          </Button>
        </Link>
        <Link href="/scan">
          <Button variant="outline" className="h-11 w-full touch-manipulation text-sm font-medium sm:h-12 sm:text-base">
            <Search className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">보안 진단 실행</span>
            <span className="sm:hidden">진단</span>
          </Button>
        </Link>
        <Link href="/reports?new=true">
          <Button variant="outline" className="h-11 w-full touch-manipulation text-sm font-medium sm:h-12 sm:text-base">
            <BarChart3 className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">보고서 생성</span>
            <span className="sm:hidden">보고서</span>
          </Button>
        </Link>
      </div>

      {/* Filter Bar */}
      <FilterBar
        activeTab={activeTab}
        dateRange={dateRange}
        setDateRange={setDateRange}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortBy={sortBy}
        setSortBy={setSortBy}
        viewMode={viewMode}
        setViewMode={setViewMode}
        onExport={() => {
          const dateStr = new Date().toISOString().slice(0, 10);
          if (activeTab === 'assets') {
            if (filteredAssets.length === 0) {
              alert('내보낼 자산이 없습니다.');
              return;
            }
            downloadCsv(
              `자산_목록_${dateStr}.csv`,
              ['이름', '유형', '주소', '상태', 'OS', '위치', '관리자', '등록일'],
              filteredAssets.map(a => [a.name, TYPE_LABELS[a.type] || a.type, a.address, a.status, a.os, a.location, a.managerName, a.createdAt])
            );
          } else if (activeTab === 'scans') {
            if (filteredScans.length === 0) {
              alert('내보낼 진단 이력이 없습니다.');
              return;
            }
            downloadCsv(
              `진단_이력_${dateStr}.csv`,
              ['파일명', '상태', '점수', '위험', '높음', '보통', '낮음', '진단일'],
              filteredScans.map(s => [s.originalName, s.status, s.score, s.critical, s.high, s.medium, s.low, s.createdAt])
            );
          } else {
            if (filteredReports.length === 0) {
              alert('내보낼 보고서가 없습니다.');
              return;
            }
            downloadCsv(
              `보고서_목록_${dateStr}.csv`,
              ['제목', '유형', '상태', '버전', '자산', '승인일', '생성일'],
              filteredReports.map(r => [r.title, r.type, r.status, r.version, r.asset?.name ?? '', r.approvedAt, r.createdAt])
            );
          }
        }}
      />

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-default">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'assets' | 'scans' | 'reports')}
              className={`-mb-px flex items-center gap-2 border-b px-0.5 py-2.5 text-[13px] transition-colors ${isActive
                  ? 'text-accent font-medium text-primary'
                  : 'border-transparent text-secondary hover:border-accent/30 hover:text-safe'
                }`}
            >
              <span className={`font-mono text-[12px] uppercase tracking-[0.1em] ${isActive ? 'text-secondary' : 'text-muted'}`}>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {/* Assets Tab */}
        {activeTab === 'assets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">등록된 자산 ({filteredAssets.length}/{assets.length})</h2>
            </div>
            {assetsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <SkeletonAssetRow key={index} />
                ))}
              </div>
            ) : assetsError ? (
              <ErrorState message={assetsError} onRetry={loadAssets} />
            ) : filteredAssets.length > 0 ? (
              <TabContentView
                data={filteredAssets}
                viewMode={viewMode}
                renderCard={AssetRow}
                renderTable={AssetTableRow}
              />
            ) : assets.length > 0 ? (
              <EmptyState message="검색 조건에 맞는 자산이 없습니다." type="assets" />
            ) : (
              <EmptyState message="등록된 자산이 없습니다. 자산 관리 페이지에서 자산을 등록해주세요." type="assets" />
            )}
          </div>
        )}

        {/* Scans Tab */}
        {activeTab === 'scans' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">진단 이력 ({filteredScans.length}/{scans.length})</h2>
            </div>
            {scansLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <SkeletonAssetRow key={index} />
                ))}
              </div>
            ) : scansError ? (
              <ErrorState message={scansError} onRetry={loadScans} />
            ) : filteredScans.length > 0 ? (
              <TabContentView
                data={filteredScans}
                viewMode={viewMode}
                renderCard={ScanRow}
                renderTable={ScanTableRow}
              />
            ) : scans.length > 0 ? (
              <EmptyState message="검색 조건에 맞는 진단 결과가 없습니다." type="scans" />
            ) : (
              <EmptyState message="진단 결과가 없습니다. 진단 페이지에서 진단을 실행해주세요." type="scans" />
            )}
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <>
            {session?.user?.plan === 'FREE' ? (
              <div className="border border-default bg-white py-16 text-center">
                <Lock className="mx-auto mb-4 h-10 w-10 text-accent" strokeWidth={1.4} />
                <h3 className="mb-2 text-xl font-semibold tracking-tight text-primary">PRO 플랜 필요</h3>
                <p className="mx-auto mb-6 max-w-md text-sm leading-relaxed text-secondary">
                  보고서 탭은 <strong className="text-primary">PRO 플랜</strong> 이상에서 이용 가능합니다.<br />
                  플랜을 업그레이드하고 통합 보고서를 확인하세요.
                </p>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 border text-accent text-accent px-6 py-3 text-[13px] font-medium text-white transition-colors hover:bg-transparent hover:text-accent"
                >
                  <Crown className="h-4 w-4" />
                  플랜 업그레이드
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Header + CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">보고서 ({filteredReports.length}/{reports.length})</h2>
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Group toggle */}
                    <div className="flex items-center border border-default">
                      <button
                        onClick={() => setGroupBy('none')}
                        className={`px-2.5 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                          groupBy === 'none'
                            ? 'text-accent text-white'
                            : 'text-secondary hover:text-accent'
                        }`}
                      >
                        리스트
                      </button>
                      <button
                        onClick={() => setGroupBy('type')}
                        className={`px-2.5 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                          groupBy === 'type'
                            ? 'text-accent text-white'
                            : 'text-secondary hover:text-accent'
                        }`}
                      >
                        유형별
                      </button>
                      <button
                        onClick={() => setGroupBy('asset')}
                        className={`px-2.5 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                          groupBy === 'asset'
                            ? 'text-accent text-white'
                            : 'text-secondary hover:text-accent'
                        }`}
                      >
                        자산별
                      </button>
                    </div>
                    {/* Create report button */}
                    <Link
                      href="/reports?new=true"
                      className="inline-flex items-center gap-1.5 border border-hover px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] text-primary transition-colors hover:text-accent hover:text-accent"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      보고서 생성
                    </Link>
                  </div>
                </div>
                {reportsLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <SkeletonAssetRow key={index} />
                    ))}
                  </div>
                ) : reportsError ? (
                  <ErrorState message={reportsError} onRetry={loadReports} />
                ) : filteredReports.length > 0 ? (
                  groupBy === 'asset' ? (
                    <GroupedReportView
                      reports={filteredReports}
                      assets={assets}
                      onViewReport={(reportId) => {
                        window.location.href = `/reports?id=${reportId}`;
                      }}
                    />
                  ) : groupBy === 'type' ? (
                    <ReportsByTypeView reports={filteredReports} />
                  ) : (
                    <div className="overflow-x-auto border border-default">
                      <table className="w-full text-sm">
                        <thead className="border-b border-default font-mono text-[12px] uppercase tracking-[0.12em] text-safe">
                          <tr>
                            <th className="w-6 px-3 py-2"></th>
                            <th className="px-3 py-2 text-left font-normal">보고서</th>
                            <th className="px-3 py-2 text-left font-normal">유형</th>
                            <th className="px-3 py-2 text-left font-normal">사용자</th>
                            <th className="px-3 py-2 text-left font-normal">자산</th>
                            <th className="px-3 py-2 text-left font-normal">상태</th>
                            <th className="px-3 py-2 text-left font-normal">생성/수정</th>
                            <th className="px-3 py-2 text-left font-normal">횟수</th>
                          </tr>
                        </thead>
                        <tbody>
                          {groupedReports.map((group) => {
                            const isExpanded = expandedReportGroups.has(group.title);
                            const uniq = <T,>(arr: T[]): T[] => arr.filter((v, i, a) => a.indexOf(v) === i);
                            const types = uniq(group.items.map(r => r.type));
                            const users = uniq(group.items.map(r => r.user?.name || r.user?.email || '알 수 없음').filter(Boolean));
                            const assets = uniq(group.items.map(r => r.asset?.name).filter(Boolean));
                            const statuses = uniq(group.items.map(r => r.status));
                            const dates = group.items.map(r => new Date(r.createdAt));
                            const earliestDate = new Date(Math.min(...dates.map(d => d.getTime())));
                            const latestDate = new Date(Math.max(...dates.map(d => d.getTime())));
                            const allSame = statuses.length === 1;

                            return (
                              <Fragment key={group.title}>
                                <tr className="cursor-pointer border-b border-default transition-colors hover:bg-base"
                                  onClick={() => toggleReportGroup(group.title)}>
                                  <td className="px-3 py-3">
                                    <svg className={`w-3.5 h-3.5 text-muted transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                  </td>
                                  <td className="px-3 py-3">
                                    <div>
                                      <span className="font-medium text-primary">{group.title}</span>
                                      <span className="ml-2 text-[12px] text-muted">({group.items.length}회)</span>
                                    </div>
                                  </td>
                                  <td className="px-3 py-3">
                                    <div className="flex flex-wrap gap-1">
                                      {types.map(t => <Badge key={t} variant="neutral" className="text-[12px]">{t}</Badge>)}
                                    </div>
                                  </td>
                                  <td className="px-3 py-3 text-secondary text-[12px]">{users.join(', ') || '-'}</td>
                                  <td className="px-3 py-3 text-secondary text-[12px]">{assets.join(', ') || '-'}</td>
                                  <td className="px-3 py-3">
                                    <Badge variant={allSame ? (statuses[0] === 'published' ? 'low' : 'medium') : 'neutral'} className="text-[12px]">
                                      {allSame ? (statuses[0] === 'published' ? '발행' : statuses[0]) : `${statuses.length}종`}
                                    </Badge>
                                  </td>
                                  <td className="px-3 py-3 text-secondary text-[12px] whitespace-nowrap">
                                    {earliestDate.toLocaleDateString('ko-KR')}
                                    {earliestDate.toISOString() !== latestDate.toISOString() && (
                                      <span className="text-accent"> ~ {latestDate.toLocaleDateString('ko-KR')}</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3 text-center text-secondary text-[12px]">{group.items.length}</td>
                                </tr>
                                {isExpanded && group.items
                                  .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                                  .map((report, idx) => (
                                  <tr key={report.id} className="border-b border-default bg-base">
                                    <td className="px-3 py-2"></td>
                                    <td className="px-3 py-2 pl-6" colSpan={7}>
                                      <div className="flex items-center gap-3 py-1">
                                        <div className="flex min-w-0 flex-1 items-center gap-2">
                                          <div className={`flex h-5 w-5 shrink-0 items-center justify-center border font-mono text-[12px] ${
                                            report.status === 'published'
                                              ? 'border-hover bg-hover text-secondary'
                                              : 'border-hover bg-base text-secondary'
                                          }`}>
                                            {idx + 1}
                                          </div>
                                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                                            <span className="text-[12px] text-muted whitespace-nowrap">
                                              {new Date(report.createdAt).toLocaleString('ko-KR', {
                                                year: 'numeric', month: '2-digit', day: '2-digit',
                                                hour: '2-digit', minute: '2-digit'
                                              })}
                                            </span>
                                            <span className="text-accent">·</span>
                                            <span className="text-[12px] text-secondary">
                                              생성: {report.user?.name || report.user?.email?.split('@')[0] || '-'}
                                            </span>
                                            {report.lastModifiedBy && report.lastModifiedBy.id !== report.user?.id && (
                                              <>
                                                <span className="text-accent">·</span>
                                                <span className="text-[12px] text-secondary">
                                                  수정: {report.lastModifiedBy.name || report.lastModifiedBy.email?.split('@')[0] || '-'}
                                                </span>
                                              </>
                                            )}
                                            {report.approvedBy && (
                                              <>
                                                <span className="text-accent">·</span>
                                                <span className="text-[12px] text-green-400/70">
                                                  승인: {report.approvedBy.name || report.approvedBy.email?.split('@')[0] || '-'}
                                                </span>
                                              </>
                                            )}
                                            {report.asset?.name && (
                                              <>
                                                <span className="text-accent">·</span>
                                                <span className="text-[12px] text-muted">자산: {report.asset.name}</span>
                                              </>
                                            )}
                                            <span className="text-accent">·</span>
                                            <Badge variant={report.status === 'published' ? 'low' : 'medium'} className="text-[12px]">
                                              {report.status === 'published' ? '발행' : '초안'}
                                            </Badge>
                                            <span className="text-[12px] font-mono text-muted">v{report.version || '1'}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                      {filteredReports.length === 0 && (
                        <div className="text-center py-8 text-muted">일치하는 보고서가 없습니다.</div>
                      )}
                    </div>
                  )
                ) : reports.length > 0 ? (
                  <EmptyState message="검색 조건에 맞는 보고서가 없습니다." type="reports" />
                ) : (
                  <div className="border border-default bg-white py-12 text-center">
                    <svg className="mx-auto mb-3 h-12 w-12 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mb-4 text-sm text-secondary">아직 생성된 보고서가 없습니다.<br />진단을 완료하고 첫 보고서를 만들어보세요.</p>
                    <Link
                      href="/reports?new=true"
                      className="inline-flex items-center gap-1.5 border text-accent text-accent px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-transparent hover:text-accent"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      첫 보고서 생성하기
                    </Link>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Sub-Components ──────────────────────────────────────────────────────────────

// ── Missing Sub-Components (TabContentView + table rows) ────────────────────────


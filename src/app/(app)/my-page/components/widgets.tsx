'use client';

// 마이페이지 위젯 (page.tsx에서 분리)

import { useState, useEffect, Fragment, useMemo, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { TenantProfilePanel } from '@/components/security/TenantProfilePanel';
import Link from '@/lib/router-link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { User, ArrowUpRight, ArrowDownRight, Minus, Activity, TrendingUp, TrendingDown, Shield, Search, FileText, BarChart3, CheckCircle, XCircle, Clock, Crown, Lock } from 'lucide-react';

import { Asset, ScanResult, Report, TYPE_LABELS, TYPE_COLORS, REPORT_TYPE_CONFIG, getContentPreview, getScoreFromContent, ReportRow } from './rows';

export interface TabContentViewProps<T> {
  data: T[];
  viewMode: 'card' | 'table';
  renderCard: React.ComponentType<{ item: T; index: number }>;
  renderTable?: React.ComponentType<{ item: T; index: number }>;
}

export function TabContentView<T>({ data, viewMode, renderCard: Card, renderTable: Table }: TabContentViewProps<T>) {
  if (viewMode === 'table' && Table) {
    return (
      <div className="overflow-x-auto border border-default">
        <table className="w-full text-sm">
          <tbody>
            {data.map((item, index) => (
              <Table key={index} item={item} index={index} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      {data.map((item, index) => (
        <Card key={index} item={item} index={index} />
      ))}
    </div>
  );
}

// KPICard Component
export interface KPICardProps {
  title: string;
  value: number | string;
  subtitle: string;
  icon: React.ReactNode;
  bg: string;
  border: string;
  trend: { icon: typeof TrendingUp | typeof TrendingDown | typeof Minus; color: string; label: string };
}

export function KPICard({ title, value, subtitle, icon, border, trend }: KPICardProps) {
  const TrendIcon = trend.icon;
  return (
    <Card className={`p-3 sm:p-4 ${border}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="mb-1 font-mono text-[12px] uppercase tracking-[0.12em] text-safe">{title}</p>
          <p className="text-2xl font-semibold tracking-tight text-primary">{value}</p>
          <p className="mt-1 text-xs text-muted">{subtitle}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center border ${border}`}>
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1 border-t border-default pt-3">
        <TrendIcon className={`h-4 w-4 ${trend.color}`} />
        <span className={`text-xs font-medium ${trend.color}`}>{trend.label}</span>
        <span className="text-xs text-muted">전월 대비</span>
      </div>
    </Card>
  );
}

// FilterBar Component
export interface FilterBarProps {
  activeTab: string;
  dateRange: 'all' | 'today' | 'week' | 'month' | 'quarter' | 'year';
  setDateRange: (range: 'all' | 'today' | 'week' | 'month' | 'quarter' | 'year') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  viewMode: 'card' | 'table';
  setViewMode: (mode: 'card' | 'table') => void;
  onExport: () => void;
}

export function FilterBar({ activeTab, dateRange, setDateRange, searchQuery, setSearchQuery, sortBy, setSortBy, viewMode, setViewMode, onExport }: FilterBarProps) {
  const dateOptions = [
    { value: 'all', label: '전체' },
    { value: 'today', label: '오늘' },
    { value: 'week', label: '이번 주' },
    { value: 'month', label: '이번 달' },
    { value: 'quarter', label: '이번 분기' },
    { value: 'year', label: '올해' },
  ];

  const sortOptions = [
    { value: 'createdAt-desc', label: '최신순' },
    { value: 'createdAt-asc', label: '오래된 순' },
    { value: 'name-asc', label: '이름순' },
    { value: 'status-desc', label: '상태순' },
  ];

  return (
    <Card className="p-4 border-default">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="검색..."
            className="w-full border border-default bg-transparent py-2 pl-10 pr-4 text-sm text-primary placeholder:text-accent transition-colors focus:text-accent focus:outline-none"
          />
        </div>

        {/* Filters */}
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {/* Date Range */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | 'today' | 'week' | 'month' | 'quarter' | 'year')}
            className="border border-default bg-transparent px-3 py-2 text-sm text-primary transition-colors focus:text-accent focus:outline-none"
          >
            {dateOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-default bg-transparent px-3 py-2 text-sm text-primary transition-colors focus:text-accent focus:outline-none"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* View Mode */}
          <div className="flex items-center border border-default">
            <button
              onClick={() => setViewMode('card')}
              className={`px-3 py-1.5 text-sm transition-colors ${viewMode === 'card' ? 'text-accent text-white' : 'text-secondary hover:text-accent'}`}
              aria-label="카드 뷰"
            >
              <div className="grid h-5 w-5 grid-cols-2 gap-1">
                <div className="bg-current opacity-50" />
                <div className="bg-current opacity-50" />
                <div className="bg-current opacity-50" />
                <div className="bg-current opacity-50" />
              </div>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-sm transition-colors ${viewMode === 'table' ? 'text-accent text-white' : 'text-secondary hover:text-accent'}`}
              aria-label="테이블 뷰"
            >
              <div className="grid h-5 w-5 grid-rows-2 gap-1">
                <div className="h-1 bg-current opacity-50" />
                <div className="h-1 bg-current opacity-50" />
              </div>
            </button>
          </div>

          {/* Export */}
          <Button
            variant="outline"
            onClick={onExport}
            className="hidden items-center gap-2 px-4 py-2 sm:flex"
            aria-label={`${activeTab === 'assets' ? '자산' : activeTab === 'scans' ? '진단' : '보고서'} 내보내기`}
          >
            <FileText className="h-4 w-4" />
            <span>내보내기</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function AssetTableRow({ item }: { item: Asset; index: number }) {
  return (
    <tr className="border-b border-default transition-colors last:border-0 hover:bg-base">
      <td className="px-4 py-3 text-sm text-primary">{item.name}</td>
      <td className="px-4 py-3 text-sm text-secondary">{item.type}</td>
      <td className="px-4 py-3 text-sm text-secondary">{item.address}</td>
      <td className="px-4 py-3">
        <Badge variant={item.status === 'active' ? 'low' : item.status === 'maintenance' ? 'medium' : 'high'}>
          {item.status === 'active' ? '활성' : item.status === 'maintenance' ? '점검' : '중단'}
        </Badge>
      </td>
    </tr>
  );
}

export function ScanTableRow({ item }: { item: ScanResult; index: number }) {
  const score = item.score ?? 0;
  return (
    <tr className="border-b border-default transition-colors last:border-0 hover:bg-base">
      <td className="px-4 py-3 text-sm text-primary">{item.originalName || item.fileName}</td>
      <td className="px-4 py-3 text-sm text-secondary">{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
      <td className="px-4 py-3 font-mono text-sm">{score}</td>
      <td className="px-4 py-3">
        <Badge variant={item.status === 'completed' ? 'low' : item.status === 'processing' ? 'medium' : 'high'}>
          {item.status === 'completed' ? '완료' : item.status === 'processing' ? '분석중' : '실패'}
        </Badge>
      </td>
    </tr>
  );
}

// Grouped Report View - Groups reports by asset/target with timeline
export interface GroupedReportViewProps {
  reports: Report[];
  assets: Asset[];
  onViewReport: (reportId: string) => void;
}

export function GroupedReportView({ reports, assets, onViewReport }: GroupedReportViewProps) {
  // Group reports by assetId
  const assetMap = new Map(assets.map(a => [a.id, a]));
  const groupedReports = new Map<string, Report[]>();
  
  reports.forEach(report => {
    const assetKey = report.assetId || 'unknown';
    if (!groupedReports.has(assetKey)) {
      groupedReports.set(assetKey, []);
    }
    groupedReports.get(assetKey)!.push(report);
  });

  // Sort each group by date (oldest first for timeline flow)
  groupedReports.forEach(group => {
    group.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  });

  const statusConfig = {
    draft: { icon: FileText, color: 'text-secondary', bg: 'bg-elevated', label: '초안' },
    published: { icon: CheckCircle, color: 'text-secondary', bg: 'bg-elevated', label: '게시됨' },
  };

  return (
    <div className="space-y-6">
      {Array.from(groupedReports.entries()).map(([assetId, groupReports]) => {
        const asset = assetMap.get(assetId);
        const assetName = asset?.name || (assetId === 'unknown' ? '자산 미지정' : `자산(${assetId.slice(0, 8)})`);
        const assetType = asset?.type || '';
        const typeLabel = TYPE_LABELS[assetType] || assetType;
        const typeColors = TYPE_COLORS[assetType] || TYPE_COLORS.SERVER;

        // Calculate trend scores
        const scores = groupReports.map(r => getScoreFromContent(r.content));
        const lastScore = scores[scores.length - 1];

        return (
          <Card key={assetId} className="p-5">
            {/* Asset Header */}
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-default">
              <div className={`border p-2.5 ${typeColors.bg} ${typeColors.text} ${typeColors.border}`}>
                <span className="font-mono text-[12px] uppercase tracking-[0.08em]">{typeLabel}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-medium text-primary">{assetName}</h3>
                  {lastScore != null && (
                    <span className={`border px-1.5 py-0.5 font-mono text-[12px] ${
                      lastScore >= 80 ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' :
                      lastScore >= 60 ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                      'border-secondary/30 bg-secondary/[0.06] text-secondary'
                    }`}>
                      {lastScore}점
                    </span>
                  )}
                </div>
                {asset && asset.address && (
                  <p className="text-xs text-muted mt-0.5">{asset.address}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">{groupReports.length}개 보고서</span>
                {scores.length >= 2 && scores[0] != null && lastScore != null && (
                  lastScore > scores[0] ? (
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  ) : lastScore < scores[0] ? (
                    <TrendingDown className="w-4 h-4 text-red-600" />
                  ) : (
                    <Minus className="w-4 h-4 text-muted" />
                  )
                )}
              </div>
            </div>

            {/* Timeline */}
            <div className="relative">
              {groupReports.map((report, index) => {
                const isLast = index === groupReports.length - 1;
                const status = statusConfig[report.status as keyof typeof statusConfig] || statusConfig.draft;
                const StatusIcon = status.icon;
                const date = new Date(report.createdAt).toLocaleDateString('ko-KR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                });
                const time = new Date(report.createdAt).toLocaleTimeString('ko-KR', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const score = scores[index];
                const prevScore = index > 0 ? scores[index - 1] : null;
                const preview = getContentPreview(report.content, 60);

                return (
                  <div key={report.id} className="relative flex gap-4 pb-6 last:pb-0">
                    {/* Timeline line + dot */}
                    <div className="relative flex flex-col items-center w-8">
                      {/* Connecting line */}
                      {!isLast && (
                        <div className="absolute bottom-0 left-1/2 top-4 w-px bg-hover" style={{ transform: 'translateX(-50%)' }} />
                      )}
                      {/* Score dot */}
                      <div className={`relative z-10 flex h-8 w-8 items-center justify-center border font-mono text-[12px] ${
                        score != null
                          ? score >= 80
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
                            : score >= 60
                              ? 'border-amber-500/30 bg-amber-500/10 text-amber-600'
                              : 'border-secondary/30 bg-secondary/10 text-secondary'
                          : `${status.bg} ${status.color} border-hover`
                      }`}>
                        {score != null ? score : <StatusIcon className="w-3.5 h-3.5" />}
                      </div>
                    </div>

                    {/* Report Card */}
                    <div className="flex-1 min-w-0 pt-1">
                      <Link
                        href={`/reports?id=${report.id}`}
                        onClick={(e) => { e.preventDefault(); onViewReport(report.id); }}
                        className="group block border border-default p-4 transition-colors hover:border-accent/40 hover:bg-base"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            {/* Title + Type badge + Status */}
                            <div className="mb-1.5 flex flex-wrap items-center gap-2">
                              {REPORT_TYPE_CONFIG[report.type] && (
                                <span className={`inline-flex items-center border px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${REPORT_TYPE_CONFIG[report.type].bg} ${REPORT_TYPE_CONFIG[report.type].color} ${REPORT_TYPE_CONFIG[report.type].border}`}>
                                  {REPORT_TYPE_CONFIG[report.type].label}
                                </span>
                              )}
                              <h4 className="truncate text-sm font-medium text-primary transition-colors group-hover:text-accent">
                                {report.title}
                              </h4>
                              <span className={`inline-flex shrink-0 items-center gap-1 border border-hover px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${status.bg} ${status.color}`}>
                                <StatusIcon className="h-2.5 w-2.5" />
                                {status.label}
                              </span>
                            </div>

                            {/* Content preview */}
                            {preview !== '내용 없음' && (
                              <p className="text-[12px] text-muted mb-2 line-clamp-1">{preview}</p>
                            )}

                            {/* Lifecycle: Created by → Modified by → Approved by */}
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-accent mb-1.5">
                              {report.user && (
                                <span className="flex items-center gap-1" title={`생성: ${report.user.name || report.user.email || ''}`}>
                                  <User className="w-2.5 h-2.5 text-accent" />
                                  생성: <span className="text-secondary font-medium">{report.user.name || report.user.email?.split('@')[0] || '알 수 없음'}</span>
                                </span>
                              )}
                              {report.lastModifiedBy && report.lastModifiedBy.id !== report.user?.id && (
                                <span className="flex items-center gap-1" title={`수정: ${report.lastModifiedBy.name || report.lastModifiedBy.email || ''}`}>
                                  <User className="w-2.5 h-2.5 text-accent" />
                                  수정: <span className="text-secondary font-medium">{report.lastModifiedBy.name || report.lastModifiedBy.email?.split('@')[0] || '알 수 없음'}</span>
                                </span>
                              )}
                              {report.approvedBy && (
                                <span className="flex items-center gap-1 text-secondary" title={`승인: ${report.approvedBy.name || report.approvedBy.email || ''}`}>
                                  <CheckCircle className="w-2.5 h-2.5" />
                                  승인: <span className="font-medium">{report.approvedBy.name || report.approvedBy.email?.split('@')[0] || '알 수 없음'}</span>
                                </span>
                              )}
                            </div>

                            {/* Meta row */}
                            <div className="flex items-center gap-3 text-[12px] text-accent">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {date} {time}
                              </span>
                            </div>
                          </div>

                          {/* Score + trend */}
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            {score != null ? (
                              <div className={`flex h-10 w-10 items-center justify-center border font-mono text-xs ${
                                score >= 80 ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' :
                                score >= 60 ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                                'border-secondary/30 bg-secondary/[0.06] text-secondary'
                              }`}>
                                {score}
                              </div>
                            ) : (
                              <div className={`flex h-10 w-10 items-center justify-center border border-default ${status.bg}`}>
                                <StatusIcon className={`w-4 h-4 ${status.color}`} />
                              </div>
                            )}
                            {prevScore != null && score != null && prevScore !== score && (
                              <div className={`flex items-center gap-0.5 text-[12px] font-semibold ${
                                score > prevScore ? 'text-emerald-600' : 'text-red-600'
                              }`}>
                                {score > prevScore ? (
                                  <ArrowUpRight className="w-2.5 h-2.5" />
                                ) : (
                                  <ArrowDownRight className="w-2.5 h-2.5" />
                                )}
                                {Math.abs(score - prevScore)}
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function ReportsByTypeView({ reports }: { reports: Report[] }) {
  const groupedByType = reports.reduce<Record<string, Report[]>>((acc, report) => {
    const key = report.type || 'other';
    if (!acc[key]) acc[key] = [];
    acc[key].push(report);
    return acc;
  }, {});

  const typeOrder = ['vulnerability_assessment', 'threat_analysis', 'unified_assessment', 'gap_analysis', 'summary'];

  return (
    <div className="space-y-6">
      {typeOrder.map(type => {
        const typeReports = groupedByType[type];
        if (!typeReports?.length) return null;
        const config = REPORT_TYPE_CONFIG[type];

        return (
          <div key={type}>
            <div className="mb-3 flex items-center gap-3">
              <div className={`border p-2 ${config?.bg || 'bg-elevated'} ${config?.color || 'text-secondary'} ${config?.border || 'border-hover'}`}>
                {config?.icon ? <config.icon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
              </div>
              <h3 className="text-sm font-medium text-primary">{config?.label || type}</h3>
              <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-muted">{typeReports.length}건</span>
            </div>
            <div className="space-y-2">
              {typeReports.map((report, index) => (
                <ReportRow key={report.id} item={report} index={index} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

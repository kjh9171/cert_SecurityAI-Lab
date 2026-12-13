'use client';

// 마이페이지 행 컴포넌트·헬퍼 (page.tsx에서 분리)

import { useState, useEffect, Fragment, useMemo, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { TenantProfilePanel } from '@/components/security/TenantProfilePanel';
import Link from '@/lib/router-link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { User, ArrowUpRight, ArrowDownRight, Minus, Activity, TrendingUp, TrendingDown, Shield, Search, FileText, BarChart3, CheckCircle, XCircle, Clock, Crown, Lock } from 'lucide-react';


// ── Types ────────────────────────────────────────────────────────────────────
export interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  description: string | null;
  location: string | null;
  os: string | null;
  status: string;
  tags: string | null;
  managerName: string | null;
  responsiblePerson: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScanResult {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  createdAt: string;
}

export interface Report {
  id: string;
  title: string;
  type: string;
  status: string;
  version?: string;
  assetId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;  asset?: {
    name: string;
    type: string;
    address: string | null;
  } | null;
  user?: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
  approvedBy?: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
  approvalComment?: string | null;
  lastModifiedBy?: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
}

export function downloadCsv(filename: string, header: string[], rows: unknown[][]) {
  const escapeCell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = '\uFEFF' + [header, ...rows].map(r => r.map(escapeCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


// ── Constants ────────────────────────────────────────────────────────────────
export const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹',
  CLOUD: '클라우드',
  ENDPOINT: '단말',
};

export const TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-elevated', text: 'text-secondary', border: 'border-hover' },
  NETWORK: { bg: 'bg-elevated', text: 'text-secondary', border: 'border-hover' },
  DATABASE: { bg: 'bg-elevated', text: 'text-secondary', border: 'border-hover' },
  WEB: { bg: 'bg-elevated', text: 'text-secondary', border: 'border-hover' },
  CLOUD: { bg: 'bg-elevated', text: 'text-secondary', border: 'border-hover' },
  ENDPOINT: { bg: 'bg-elevated', text: 'text-secondary', border: 'border-hover' },
};

export const REPORT_TYPE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string; border: string }> = {
  vulnerability_assessment: {
    label: '서버진단결과보고서',
    icon: BarChart3,
    color: 'text-secondary',
    bg: 'bg-elevated',
    border: 'border-hover',
  },
  unified_assessment: {
    label: '위협분석보고서',
    icon: Shield,
    color: 'text-secondary',
    bg: 'bg-elevated',
    border: 'border-hover',
  },
  threat_analysis: {
    label: '위협분석보고서',
    icon: Shield,
    color: 'text-secondary',
    bg: 'bg-elevated',
    border: 'border-hover',
  },
  gap_analysis: {
    label: '갭분석결과',
    icon: BarChart3,
    color: 'text-secondary',
    bg: 'bg-elevated',
    border: 'border-hover',
  },
  summary: {
    label: '요약보고서',
    icon: FileText,
    color: 'text-secondary',
    bg: 'bg-elevated',
    border: 'border-hover',
  },
};

export const STATUS_ICONS = {
  active: { icon: CheckCircle, color: 'text-emerald-600' },
  inactive: { icon: Minus, color: 'text-secondary' },
  completed: { icon: CheckCircle, color: 'text-emerald-600' },
  pending: { icon: Clock, color: 'text-amber-600' },
  failed: { icon: XCircle, color: 'text-red-600' },
  draft: { icon: FileText, color: 'text-secondary' },
  published: { icon: CheckCircle, color: 'text-secondary' },
};

export function scoreColor(s: number | null | undefined): string {
  if (s == null) return 'var(--text-muted)';
  return s < 60 ? 'var(--accent-red)' : s < 80 ? 'var(--accent-yellow)' : 'var(--accent-cyan)';
}

export function getTrend(current: number, previous: number): { icon: typeof TrendingUp | typeof TrendingDown | typeof Minus; color: string; label: string } {
  if (previous === 0) return { icon: Minus, color: 'text-secondary', label: '—' };
  const change = ((current - previous) / previous) * 100;
  if (change > 5) return { icon: TrendingUp, color: 'text-emerald-600', label: `+${change.toFixed(1)}%` };
  if (change < -5) return { icon: TrendingDown, color: 'text-red-600', label: `${change.toFixed(1)}%` };
  return { icon: Minus, color: 'text-secondary', label: '보합' };
}

// ── Components ──────────────────────────────────────────────────────────────
export function SkeletonAssetRow() {
  return (
    <Card className="p-4">
      <div className="animate-pulse space-y-3">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-hover"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 bg-hover"></div>
            <div className="h-3 w-2/3 bg-hover"></div>
            <div className="h-3 w-1/2 bg-hover"></div>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="text-center py-12">
      <div className="text-red-600 mb-3">
        <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <p className="text-secondary mb-3">{message}</p>
      <Button variant="outline" onClick={onRetry}>다시 시도</Button>
    </Card>
  );
}

export function EmptyState({ message, type = 'assets' }: { message: string; type?: 'assets' | 'scans' | 'reports' }) {
  const getEmptyStateConfig = () => {
    switch (type) {
      case 'assets':
        return {
          icon: Shield,
          title: '등록된 자산이 없습니다',
          description: 'ISMS-P 인증을 위해 먼저 자산을 등록해보세요. 자산은 서버, 네트워크, 데이터베이스 등 보안 자산의 기본 단위입니다.',
          primaryAction: {
            label: '자산 관리 바로가기',
            href: '/assets'
          },
          secondaryAction: {
            label: '자산 등록 방법 알아보기',
            href: '/assets'
          }
        };
      case 'scans':
        return {
          icon: Search,
          title: '진단 결과가 없습니다',
          description: '보안 진단을 실행하여 시스템의 취약점을 발견하고 ISMS-P 통제항목과 매핑해보세요.',
          primaryAction: {
            label: '진단 시작하기',
            href: '/scan'
          },
          secondaryAction: {
            label: '진단 가이드 보기',
            href: '/scan'
          }
        };
      case 'reports':
        return {
          icon: FileText,
          title: '보고서가 없습니다',
          description: '진단 결과와 갭 분석을 바탕으로 통합 보고서를 생성하여 ISMS-P 인증에 필요한 문서를 완성하세요.',
          primaryAction: {
            label: '보고서 바로가기',
            href: '/reports'
          },
          secondaryAction: {
            label: '보고서 템플릿 보기',
            href: '/reports'
          }
        };
      default:
        return {
          icon: Shield,
          title: '데이터가 없습니다',
          description: message,
          primaryAction: {
            label: '시작하기',
            href: '/'
          },
          secondaryAction: {
            label: '도움말 보기',
            href: '/help'
          }
        };
    }
  };

  const config = getEmptyStateConfig();
  const Icon = config.icon as typeof Shield;

  return (
    <Card className="break-keep px-8 py-16 text-center">
      <div className="mx-auto max-w-md">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center border border-hover text-secondary">
          <Icon className="h-7 w-7" strokeWidth={1.4} />
        </div>
        <h3 className="mb-3 text-xl font-semibold tracking-tight text-primary">{config.title}</h3>
        <p className="mb-8 leading-relaxed text-secondary">{config.description}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href={config.primaryAction.href}>
            <Button className="w-full sm:w-auto">
              {config.primaryAction.label}
            </Button>
          </Link>
          {config.secondaryAction && (
            <Link href={config.secondaryAction.href}>
              <Button variant="outline" className="w-full sm:w-auto">
                {config.secondaryAction.label}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}

export function AssetRow({ item: asset }: { item: Asset; index: number }) {
  const tc = TYPE_COLORS[asset.type] || TYPE_COLORS.SERVER;
  const date = new Date(asset.createdAt).toLocaleDateString('ko-KR');
  const statusConfig = STATUS_ICONS[asset.status as keyof typeof STATUS_ICONS] || STATUS_ICONS.inactive;
  const StatusIcon = statusConfig.icon;

  return (
    <Link href={`/assets?id=${asset.id}`} className="block group">
      <Card className="cursor-pointer transition-colors hover:border-accent/40 hover:bg-base">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className={`border p-2.5 ${tc.bg} ${tc.text} ${tc.border}`}>
              <span className="font-mono text-[12px] uppercase tracking-[0.08em]">{TYPE_LABELS[asset.type] || '기타'}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-primary transition-colors group-hover:text-accent">{asset.name}</h3>
                <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${statusConfig.color} ${statusConfig.icon === CheckCircle ? 'border-emerald-500/30 bg-emerald-500/[0.06]' : statusConfig.icon === Minus ? 'border-hover bg-base' : 'border-secondary/30 bg-secondary/[0.06]'}`}>
                  <StatusIcon className="w-3 h-3" />
                  {asset.status === 'active' ? '활성' : asset.status === 'inactive' ? '비활성' : '폐기'}
                </span>
              </div>
              <p className="text-xs text-secondary mt-0.5">
                {asset.os || 'OS 미등록'} • {asset.address}
                {asset.location && ` • ${asset.location}`}
              </p>
              {(asset.managerName || asset.responsiblePerson) && (
                <p className="text-xs text-muted mt-0.5">
                  {asset.managerName && <span className="inline-flex items-center gap-0.5 text-muted">관리자: {asset.managerName}</span>}
                  {asset.managerName && asset.responsiblePerson && <span className="mx-1 text-accent">·</span>}
                  {asset.responsiblePerson && <span className="inline-flex items-center gap-0.5 text-muted">책임자: {asset.responsiblePerson}</span>}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="text-secondary">등록일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function ScanRow({ item: scan }: { item: ScanResult; index: number }) {
  const date = new Date(scan.createdAt).toLocaleDateString('ko-KR');
  const score = scan.score;
  const scColor = scoreColor(score);
  const statusConfig = STATUS_ICONS[scan.status as keyof typeof STATUS_ICONS] || STATUS_ICONS.pending;
  const StatusIcon = statusConfig.icon;

  return (
    <Link href={`/scan/results?scanId=${scan.id}`} className="block group">
      <Card className="cursor-pointer transition-colors hover:border-accent/40 hover:bg-base">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <h3 className="truncate font-medium text-primary transition-colors group-hover:text-accent">
                {scan.originalName || scan.fileName}
              </h3>
              <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${statusConfig.color} ${statusConfig.icon === CheckCircle ? 'border-emerald-500/30 bg-emerald-500/[0.06]' : statusConfig.icon === Clock ? 'border-amber-500/30 bg-amber-500/[0.06]' : 'border-secondary/30 bg-secondary/[0.06]'}`}>
                <StatusIcon className="h-3 w-3" />
                {scan.status === 'completed' ? '완료' : scan.status === 'pending' ? '대기중' : '실패'}
              </span>
            </div>
            <p className="text-xs text-secondary">
              {scan.status === 'completed' && score !== null && (
                <span>
                  점수: <span style={{ color: scColor }}>{score}</span>점
                  {score >= 80 && <span className="ml-1 font-medium text-emerald-600">양호</span>}
                  {score >= 60 && score < 80 && <span className="ml-1 font-medium text-amber-600">주의</span>}
                  {score < 60 && <span className="ml-1 font-medium text-red-600">위험</span>}
                </span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 font-mono text-[12px] uppercase tracking-[0.08em] text-muted">
            <span>진단일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function getContentPreview(content: string, maxLen = 80): string {
  try {
    const parsed = JSON.parse(content);
    const text = [
      parsed.overview?.summary,
      parsed.summary,
      parsed.recommendations?.join(' '),
      parsed.findings?.map((f: { title?: string }) => f.title)?.join(' '),
    ].filter(Boolean).join(' ');
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text || '내용 없음';
  } catch {
    const stripped = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    return stripped.length > maxLen ? stripped.slice(0, maxLen) + '...' : stripped || '내용 없음';
  }
}

export function getScoreFromContent(content: string): number | null {
  try {
    const parsed = JSON.parse(content);
    return parsed.score ?? parsed.overallScore ?? parsed.overview?.score ?? null;
  } catch {
    return null;
  }
}

export function UserBadge({ user, label }: { user?: Report['user'] | Report['approvedBy'] | Report['lastModifiedBy'] | null; label: string }) {
  if (!user) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-muted" title={`${label}: ${user.name || user.email || ''}`}>
      <User className="w-3 h-3 text-accent" />
      <span>{label} <span className="text-secondary font-medium">{user.name || user.email?.split('@')[0] || '알 수 없음'}</span></span>
    </span>
  );
}

export function ReportRow({ item: report }: { item: Report; index: number }) {
  const createdAt = new Date(report.createdAt).toLocaleDateString('ko-KR');
  const statusConfig = STATUS_ICONS[report.status as keyof typeof STATUS_ICONS] || STATUS_ICONS.draft;
  const StatusIcon = statusConfig.icon;
  const score = getScoreFromContent(report.content);
  const preview = getContentPreview(report.content);
  const reportTypeConfig = REPORT_TYPE_CONFIG[report.type] || null;

  return (
    <Link href={`/reports?id=${report.id}`} className="block group">
      <Card className="cursor-pointer transition-colors hover:border-accent/40 hover:bg-base">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            {/* Title + Type badge + Status */}
            <div className="flex flex-wrap items-center gap-2">
              {reportTypeConfig && (
                <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${reportTypeConfig.bg} ${reportTypeConfig.color} ${reportTypeConfig.border}`}>
                  {reportTypeConfig.label}
                </span>
              )}
              <h3 className="truncate text-sm font-medium text-primary transition-colors group-hover:text-accent">
                {report.title}
              </h3>
              <span className={`inline-flex items-center gap-1 border border-hover px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${report.status === 'published' ? 'bg-elevated text-secondary' : 'bg-base text-secondary'}`}>
                <StatusIcon className="h-2.5 w-2.5" />
                {report.status === 'published' ? '승인됨' : '초안'}
              </span>
            </div>

            {/* Lifecycle: Created by → Modified by → Approved by */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <UserBadge user={report.user} label="생성" />
              {report.lastModifiedBy && report.lastModifiedBy.id !== report.user?.id && (
                <UserBadge user={report.lastModifiedBy} label="수정" />
              )}
              {report.approvedBy && (
                <UserBadge user={report.approvedBy} label="승인" />
              )}
            </div>

            {report.approvalComment && (
              <div className="mt-2 text-xs text-muted bg-base rounded-lg p-2 border border-default">
                <span className="text-secondary font-medium">승인 코멘트:</span> {report.approvalComment}
              </div>
            )}

            {/* Asset + Type + Date */}
            <div className="flex items-center gap-3 text-[12px] text-accent">
              {report.asset && (
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  {report.asset.name}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {createdAt}
              </span>
              {report.approvedAt && (
                <span className="flex items-center gap-1 text-secondary">
                  <CheckCircle className="w-3 h-3" />
                  승인일: {new Date(report.approvedAt).toLocaleDateString('ko-KR')}
                </span>
              )}
            </div>

            {/* Content preview */}
            {preview !== '내용 없음' && (
              <p className="text-xs text-muted line-clamp-2 leading-relaxed">{preview}</p>
            )}
          </div>

          {/* Score badge */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            {score != null ? (
              <div className={`flex h-12 w-12 items-center justify-center border font-mono text-sm ${
                score >= 80 ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' :
                score >= 60 ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                'border-secondary/30 bg-secondary/[0.06] text-secondary'
              }`}>
                {score}
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center border border-default bg-base">
                <FileText className="h-5 w-5 text-muted" />
              </div>
            )}
            <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-muted">점수</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}


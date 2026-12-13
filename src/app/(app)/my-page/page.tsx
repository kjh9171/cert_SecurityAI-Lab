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

// ── Types ────────────────────────────────────────────────────────────────────
interface Asset {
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

interface ScanResult {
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

interface Report {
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

function downloadCsv(filename: string, header: string[], rows: unknown[][]) {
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
const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹',
  CLOUD: '클라우드',
  ENDPOINT: '단말',
};

const TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-[#f5f5f5]', text: 'text-[#555555]', border: 'border-[#d9dde3]' },
  NETWORK: { bg: 'bg-[#f5f5f5]', text: 'text-[#555555]', border: 'border-[#d9dde3]' },
  DATABASE: { bg: 'bg-[#f5f5f5]', text: 'text-[#555555]', border: 'border-[#d9dde3]' },
  WEB: { bg: 'bg-[#f5f5f5]', text: 'text-[#555555]', border: 'border-[#d9dde3]' },
  CLOUD: { bg: 'bg-[#f5f5f5]', text: 'text-[#555555]', border: 'border-[#d9dde3]' },
  ENDPOINT: { bg: 'bg-[#f5f5f5]', text: 'text-[#555555]', border: 'border-[#d9dde3]' },
};

const REPORT_TYPE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string; border: string }> = {
  vulnerability_assessment: {
    label: '서버진단결과보고서',
    icon: BarChart3,
    color: 'text-[#555555]',
    bg: 'bg-[#f5f5f5]',
    border: 'border-[#d9dde3]',
  },
  unified_assessment: {
    label: '위협분석보고서',
    icon: Shield,
    color: 'text-[#555555]',
    bg: 'bg-[#f5f5f5]',
    border: 'border-[#d9dde3]',
  },
  threat_analysis: {
    label: '위협분석보고서',
    icon: Shield,
    color: 'text-[#555555]',
    bg: 'bg-[#f5f5f5]',
    border: 'border-[#d9dde3]',
  },
  gap_analysis: {
    label: '갭분석결과',
    icon: BarChart3,
    color: 'text-[#555555]',
    bg: 'bg-[#f5f5f5]',
    border: 'border-[#d9dde3]',
  },
  summary: {
    label: '요약보고서',
    icon: FileText,
    color: 'text-[#555555]',
    bg: 'bg-[#f5f5f5]',
    border: 'border-[#d9dde3]',
  },
};

const STATUS_ICONS = {
  active: { icon: CheckCircle, color: 'text-emerald-600' },
  inactive: { icon: Minus, color: 'text-[#6b6b6b]' },
  completed: { icon: CheckCircle, color: 'text-emerald-600' },
  pending: { icon: Clock, color: 'text-amber-600' },
  failed: { icon: XCircle, color: 'text-red-600' },
  draft: { icon: FileText, color: 'text-[#6b6b6b]' },
  published: { icon: CheckCircle, color: 'text-[#555555]' },
};

function scoreColor(s: number | null | undefined): string {
  if (s == null) return '#9CA3AF';
  return s < 60 ? '#EF4444' : s < 80 ? '#F59E0B' : '#10B981';
}

function getTrend(current: number, previous: number): { icon: typeof TrendingUp | typeof TrendingDown | typeof Minus; color: string; label: string } {
  if (previous === 0) return { icon: Minus, color: 'text-[#6b6b6b]', label: '—' };
  const change = ((current - previous) / previous) * 100;
  if (change > 5) return { icon: TrendingUp, color: 'text-emerald-600', label: `+${change.toFixed(1)}%` };
  if (change < -5) return { icon: TrendingDown, color: 'text-red-600', label: `${change.toFixed(1)}%` };
  return { icon: Minus, color: 'text-[#6b6b6b]', label: '보합' };
}

// ── Components ──────────────────────────────────────────────────────────────
function SkeletonAssetRow() {
  return (
    <Card className="p-4">
      <div className="animate-pulse space-y-3">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-[#ececec]"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 bg-[#ececec]"></div>
            <div className="h-3 w-2/3 bg-[#ececec]"></div>
            <div className="h-3 w-1/2 bg-[#ececec]"></div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="text-center py-12">
      <div className="text-red-600 mb-3">
        <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <p className="text-[#555555] mb-3">{message}</p>
      <Button variant="outline" onClick={onRetry}>다시 시도</Button>
    </Card>
  );
}

function EmptyState({ message, type = 'assets' }: { message: string; type?: 'assets' | 'scans' | 'reports' }) {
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
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center border border-[#d9dde3] text-[#737373]">
          <Icon className="h-7 w-7" strokeWidth={1.4} />
        </div>
        <h3 className="mb-3 text-xl font-semibold tracking-tight text-[#1a1a1a]">{config.title}</h3>
        <p className="mb-8 leading-relaxed text-[#6b6b6b]">{config.description}</p>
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

function AssetRow({ item: asset }: { item: Asset; index: number }) {
  const tc = TYPE_COLORS[asset.type] || TYPE_COLORS.SERVER;
  const date = new Date(asset.createdAt).toLocaleDateString('ko-KR');
  const statusConfig = STATUS_ICONS[asset.status as keyof typeof STATUS_ICONS] || STATUS_ICONS.inactive;
  const StatusIcon = statusConfig.icon;

  return (
    <Link href={`/assets?id=${asset.id}`} className="block group">
      <Card className="cursor-pointer transition-colors hover:border-[#10b981]/40 hover:bg-[#f7f7f7]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className={`border p-2.5 ${tc.bg} ${tc.text} ${tc.border}`}>
              <span className="font-mono text-[12px] uppercase tracking-[0.08em]">{TYPE_LABELS[asset.type] || '기타'}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-[#1a1a1a] transition-colors group-hover:text-[#10b981]">{asset.name}</h3>
                <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${statusConfig.color} ${statusConfig.icon === CheckCircle ? 'border-emerald-500/30 bg-emerald-500/[0.06]' : statusConfig.icon === Minus ? 'border-[#d9dde3] bg-[#f7f7f7]' : 'border-[#dc2626]/30 bg-[#dc2626]/[0.06]'}`}>
                  <StatusIcon className="w-3 h-3" />
                  {asset.status === 'active' ? '활성' : asset.status === 'inactive' ? '비활성' : '폐기'}
                </span>
              </div>
              <p className="text-xs text-[#6b6b6b] mt-0.5">
                {asset.os || 'OS 미등록'} • {asset.address}
                {asset.location && ` • ${asset.location}`}
              </p>
              {(asset.managerName || asset.responsiblePerson) && (
                <p className="text-xs text-[#888888] mt-0.5">
                  {asset.managerName && <span className="inline-flex items-center gap-0.5 text-[#888888]">관리자: {asset.managerName}</span>}
                  {asset.managerName && asset.responsiblePerson && <span className="mx-1 text-[#9c9c9c]">·</span>}
                  {asset.responsiblePerson && <span className="inline-flex items-center gap-0.5 text-[#888888]">책임자: {asset.responsiblePerson}</span>}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#888888]">
            <span className="text-[#6b6b6b]">등록일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function ScanRow({ item: scan }: { item: ScanResult; index: number }) {
  const date = new Date(scan.createdAt).toLocaleDateString('ko-KR');
  const score = scan.score;
  const scColor = scoreColor(score);
  const statusConfig = STATUS_ICONS[scan.status as keyof typeof STATUS_ICONS] || STATUS_ICONS.pending;
  const StatusIcon = statusConfig.icon;

  return (
    <Link href={`/scan/results?scanId=${scan.id}`} className="block group">
      <Card className="cursor-pointer transition-colors hover:border-[#10b981]/40 hover:bg-[#f7f7f7]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <h3 className="truncate font-medium text-[#1a1a1a] transition-colors group-hover:text-[#10b981]">
                {scan.originalName || scan.fileName}
              </h3>
              <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${statusConfig.color} ${statusConfig.icon === CheckCircle ? 'border-emerald-500/30 bg-emerald-500/[0.06]' : statusConfig.icon === Clock ? 'border-amber-500/30 bg-amber-500/[0.06]' : 'border-[#dc2626]/30 bg-[#dc2626]/[0.06]'}`}>
                <StatusIcon className="h-3 w-3" />
                {scan.status === 'completed' ? '완료' : scan.status === 'pending' ? '대기중' : '실패'}
              </span>
            </div>
            <p className="text-xs text-[#6b6b6b]">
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
          <div className="flex shrink-0 items-center gap-3 font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">
            <span>진단일: {date}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function getContentPreview(content: string, maxLen = 80): string {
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

function getScoreFromContent(content: string): number | null {
  try {
    const parsed = JSON.parse(content);
    return parsed.score ?? parsed.overallScore ?? parsed.overview?.score ?? null;
  } catch {
    return null;
  }
}

function UserBadge({ user, label }: { user?: Report['user'] | Report['approvedBy'] | Report['lastModifiedBy'] | null; label: string }) {
  if (!user) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-[#888888]" title={`${label}: ${user.name || user.email || ''}`}>
      <User className="w-3 h-3 text-[#9c9c9c]" />
      <span>{label} <span className="text-[#6b6b6b] font-medium">{user.name || user.email?.split('@')[0] || '알 수 없음'}</span></span>
    </span>
  );
}

function ReportRow({ item: report }: { item: Report; index: number }) {
  const createdAt = new Date(report.createdAt).toLocaleDateString('ko-KR');
  const statusConfig = STATUS_ICONS[report.status as keyof typeof STATUS_ICONS] || STATUS_ICONS.draft;
  const StatusIcon = statusConfig.icon;
  const score = getScoreFromContent(report.content);
  const preview = getContentPreview(report.content);
  const reportTypeConfig = REPORT_TYPE_CONFIG[report.type] || null;

  return (
    <Link href={`/reports?id=${report.id}`} className="block group">
      <Card className="cursor-pointer transition-colors hover:border-[#10b981]/40 hover:bg-[#f7f7f7]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            {/* Title + Type badge + Status */}
            <div className="flex flex-wrap items-center gap-2">
              {reportTypeConfig && (
                <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${reportTypeConfig.bg} ${reportTypeConfig.color} ${reportTypeConfig.border}`}>
                  {reportTypeConfig.label}
                </span>
              )}
              <h3 className="truncate text-sm font-medium text-[#1a1a1a] transition-colors group-hover:text-[#10b981]">
                {report.title}
              </h3>
              <span className={`inline-flex items-center gap-1 border border-[#d9dde3] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${report.status === 'published' ? 'bg-[#f5f5f5] text-[#555555]' : 'bg-[#fafafa] text-[#6b6b6b]'}`}>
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
              <div className="mt-2 text-xs text-[#888888] bg-[#fafafa] rounded-lg p-2 border border-[#e2e8f0]">
                <span className="text-[#6b6b6b] font-medium">승인 코멘트:</span> {report.approvalComment}
              </div>
            )}

            {/* Asset + Type + Date */}
            <div className="flex items-center gap-3 text-[12px] text-[#9c9c9c]">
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
                <span className="flex items-center gap-1 text-[#6b6b6b]">
                  <CheckCircle className="w-3 h-3" />
                  승인일: {new Date(report.approvedAt).toLocaleDateString('ko-KR')}
                </span>
              )}
            </div>

            {/* Content preview */}
            {preview !== '내용 없음' && (
              <p className="text-xs text-[#888888] line-clamp-2 leading-relaxed">{preview}</p>
            )}
          </div>

          {/* Score badge */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            {score != null ? (
              <div className={`flex h-12 w-12 items-center justify-center border font-mono text-sm ${
                score >= 80 ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' :
                score >= 60 ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                'border-[#dc2626]/30 bg-[#dc2626]/[0.06] text-[#dc2626]'
              }`}>
                {score}
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center border border-[#e2e8f0] bg-[#f7f7f7]">
                <FileText className="h-5 w-5 text-[#888888]" />
              </div>
            )}
            <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">점수</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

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
              <Badge variant="neutral" className="text-xs bg-[#f0f0f0] text-[#555555]">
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
          icon={<Shield className="text-xl text-[#555555]" />}
          bg="bg-[#f7f7f7]"
          border="border-[#d9dde3]"
          trend={getTrend(assets.length, Math.max(0, assets.length - 1))}
        />
        <KPICard
          title="진단 상태"
          value={scans.filter(s => s.status === 'completed').length}
          subtitle={scans.length > 0 ? `${scans.filter(s => s.status === 'completed').length}/${scans.length} 완료` : '없음'}
          icon={<Activity className="text-xl text-emerald-600" />}
          bg="bg-[#f7f7f7]"
          border="border-[#d9dde3]"
          trend={getTrend(scans.filter(s => s.status === 'completed').length, Math.max(0, scans.filter(s => s.status === 'completed').length - 1))}
        />
        <KPICard
          title="보고서"
          value={reports.length}
          subtitle={`${reports.filter(r => r.status === 'published').length}개 게시됨`}
          icon={<FileText className="text-xl text-[#555555]" />}
          bg="bg-[#f7f7f7]"
          border="border-[#d9dde3]"
          trend={getTrend(reports.length, Math.max(0, reports.length - 1))}
        />
        <KPICard
          title="보안 점수"
          value={scans.length > 0 ? Math.round(scans.filter(s => s.score).reduce((sum, s) => sum + (s.score || 0), 0) / scans.filter(s => s.score).length) : 0}
          subtitle="평균 점수"
          icon={<BarChart3 className="text-xl text-amber-600" />}
          bg="bg-[#f7f7f7]"
          border="border-[#d9dde3]"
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
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-[#e2e8f0]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'assets' | 'scans' | 'reports')}
              className={`-mb-px flex items-center gap-2 border-b px-0.5 py-2.5 text-[13px] transition-colors ${isActive
                  ? 'border-[#10b981] font-medium text-[#0f172a]'
                  : 'border-transparent text-[#737373] hover:border-[#10b981]/30 hover:text-[#059669]'
                }`}
            >
              <span className={`font-mono text-[12px] uppercase tracking-[0.1em] ${isActive ? 'text-[#555555]' : 'text-[#929292]'}`}>{tab.icon}</span>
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
              <h2 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">등록된 자산 ({filteredAssets.length}/{assets.length})</h2>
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
              <h2 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">진단 이력 ({filteredScans.length}/{scans.length})</h2>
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
              <div className="border border-[#e2e8f0] bg-white py-16 text-center">
                <Lock className="mx-auto mb-4 h-10 w-10 text-[#9c9c9c]" strokeWidth={1.4} />
                <h3 className="mb-2 text-xl font-semibold tracking-tight text-[#1a1a1a]">PRO 플랜 필요</h3>
                <p className="mx-auto mb-6 max-w-md text-sm leading-relaxed text-[#6b6b6b]">
                  보고서 탭은 <strong className="text-[#1a1a1a]">PRO 플랜</strong> 이상에서 이용 가능합니다.<br />
                  플랜을 업그레이드하고 통합 보고서를 확인하세요.
                </p>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 border border-[#10b981] bg-[#10b981] px-6 py-3 text-[13px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#10b981]"
                >
                  <Crown className="h-4 w-4" />
                  플랜 업그레이드
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Header + CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">보고서 ({filteredReports.length}/{reports.length})</h2>
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Group toggle */}
                    <div className="flex items-center border border-[#e2e8f0]">
                      <button
                        onClick={() => setGroupBy('none')}
                        className={`px-2.5 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                          groupBy === 'none'
                            ? 'bg-[#10b981] text-white'
                            : 'text-[#6b6b6b] hover:text-[#10b981]'
                        }`}
                      >
                        리스트
                      </button>
                      <button
                        onClick={() => setGroupBy('type')}
                        className={`px-2.5 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                          groupBy === 'type'
                            ? 'bg-[#10b981] text-white'
                            : 'text-[#6b6b6b] hover:text-[#10b981]'
                        }`}
                      >
                        유형별
                      </button>
                      <button
                        onClick={() => setGroupBy('asset')}
                        className={`px-2.5 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                          groupBy === 'asset'
                            ? 'bg-[#10b981] text-white'
                            : 'text-[#6b6b6b] hover:text-[#10b981]'
                        }`}
                      >
                        자산별
                      </button>
                    </div>
                    {/* Create report button */}
                    <Link
                      href="/reports?new=true"
                      className="inline-flex items-center gap-1.5 border border-[#d1d5db] px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]"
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
                    <div className="overflow-x-auto border border-[#e2e8f0]">
                      <table className="w-full text-sm">
                        <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">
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
                                <tr className="cursor-pointer border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]"
                                  onClick={() => toggleReportGroup(group.title)}>
                                  <td className="px-3 py-3">
                                    <svg className={`w-3.5 h-3.5 text-[#888888] transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                  </td>
                                  <td className="px-3 py-3">
                                    <div>
                                      <span className="font-medium text-[#1a1a1a]">{group.title}</span>
                                      <span className="ml-2 text-[12px] text-[#888888]">({group.items.length}회)</span>
                                    </div>
                                  </td>
                                  <td className="px-3 py-3">
                                    <div className="flex flex-wrap gap-1">
                                      {types.map(t => <Badge key={t} variant="neutral" className="text-[12px]">{t}</Badge>)}
                                    </div>
                                  </td>
                                  <td className="px-3 py-3 text-[#6b6b6b] text-[12px]">{users.join(', ') || '-'}</td>
                                  <td className="px-3 py-3 text-[#6b6b6b] text-[12px]">{assets.join(', ') || '-'}</td>
                                  <td className="px-3 py-3">
                                    <Badge variant={allSame ? (statuses[0] === 'published' ? 'low' : 'medium') : 'neutral'} className="text-[12px]">
                                      {allSame ? (statuses[0] === 'published' ? '발행' : statuses[0]) : `${statuses.length}종`}
                                    </Badge>
                                  </td>
                                  <td className="px-3 py-3 text-[#6b6b6b] text-[12px] whitespace-nowrap">
                                    {earliestDate.toLocaleDateString('ko-KR')}
                                    {earliestDate.toISOString() !== latestDate.toISOString() && (
                                      <span className="text-[#9c9c9c]"> ~ {latestDate.toLocaleDateString('ko-KR')}</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3 text-center text-[#6b6b6b] text-[12px]">{group.items.length}</td>
                                </tr>
                                {isExpanded && group.items
                                  .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                                  .map((report, idx) => (
                                  <tr key={report.id} className="border-b border-[#e2e8f0] bg-[#fafafa]">
                                    <td className="px-3 py-2"></td>
                                    <td className="px-3 py-2 pl-6" colSpan={7}>
                                      <div className="flex items-center gap-3 py-1">
                                        <div className="flex min-w-0 flex-1 items-center gap-2">
                                          <div className={`flex h-5 w-5 shrink-0 items-center justify-center border font-mono text-[12px] ${
                                            report.status === 'published'
                                              ? 'border-[#c8c8c8] bg-[#f0f0f0] text-[#4a4a4a]'
                                              : 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]'
                                          }`}>
                                            {idx + 1}
                                          </div>
                                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                                            <span className="text-[12px] text-[#888888] whitespace-nowrap">
                                              {new Date(report.createdAt).toLocaleString('ko-KR', {
                                                year: 'numeric', month: '2-digit', day: '2-digit',
                                                hour: '2-digit', minute: '2-digit'
                                              })}
                                            </span>
                                            <span className="text-[#9c9c9c]">·</span>
                                            <span className="text-[12px] text-[#6b6b6b]">
                                              생성: {report.user?.name || report.user?.email?.split('@')[0] || '-'}
                                            </span>
                                            {report.lastModifiedBy && report.lastModifiedBy.id !== report.user?.id && (
                                              <>
                                                <span className="text-[#9c9c9c]">·</span>
                                                <span className="text-[12px] text-[#6b6b6b]">
                                                  수정: {report.lastModifiedBy.name || report.lastModifiedBy.email?.split('@')[0] || '-'}
                                                </span>
                                              </>
                                            )}
                                            {report.approvedBy && (
                                              <>
                                                <span className="text-[#9c9c9c]">·</span>
                                                <span className="text-[12px] text-green-400/70">
                                                  승인: {report.approvedBy.name || report.approvedBy.email?.split('@')[0] || '-'}
                                                </span>
                                              </>
                                            )}
                                            {report.asset?.name && (
                                              <>
                                                <span className="text-[#9c9c9c]">·</span>
                                                <span className="text-[12px] text-[#888888]">자산: {report.asset.name}</span>
                                              </>
                                            )}
                                            <span className="text-[#9c9c9c]">·</span>
                                            <Badge variant={report.status === 'published' ? 'low' : 'medium'} className="text-[12px]">
                                              {report.status === 'published' ? '발행' : '초안'}
                                            </Badge>
                                            <span className="text-[12px] font-mono text-[#888888]">v{report.version || '1'}</span>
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
                        <div className="text-center py-8 text-[#888888]">일치하는 보고서가 없습니다.</div>
                      )}
                    </div>
                  )
                ) : reports.length > 0 ? (
                  <EmptyState message="검색 조건에 맞는 보고서가 없습니다." type="reports" />
                ) : (
                  <div className="border border-[#e2e8f0] bg-white py-12 text-center">
                    <svg className="mx-auto mb-3 h-12 w-12 text-[#9c9c9c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mb-4 text-sm text-[#6b6b6b]">아직 생성된 보고서가 없습니다.<br />진단을 완료하고 첫 보고서를 만들어보세요.</p>
                    <Link
                      href="/reports?new=true"
                      className="inline-flex items-center gap-1.5 border border-[#10b981] bg-[#10b981] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#10b981]"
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

interface TabContentViewProps<T> {
  data: T[];
  viewMode: 'card' | 'table';
  renderCard: React.ComponentType<{ item: T; index: number }>;
  renderTable?: React.ComponentType<{ item: T; index: number }>;
}

function TabContentView<T>({ data, viewMode, renderCard: Card, renderTable: Table }: TabContentViewProps<T>) {
  if (viewMode === 'table' && Table) {
    return (
      <div className="overflow-x-auto border border-[#e2e8f0]">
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
interface KPICardProps {
  title: string;
  value: number | string;
  subtitle: string;
  icon: React.ReactNode;
  bg: string;
  border: string;
  trend: { icon: typeof TrendingUp | typeof TrendingDown | typeof Minus; color: string; label: string };
}

function KPICard({ title, value, subtitle, icon, border, trend }: KPICardProps) {
  const TrendIcon = trend.icon;
  return (
    <Card className={`p-3 sm:p-4 ${border}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="mb-1 font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">{title}</p>
          <p className="text-2xl font-semibold tracking-tight text-[#1a1a1a]">{value}</p>
          <p className="mt-1 text-xs text-[#888888]">{subtitle}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center border ${border}`}>
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1 border-t border-[#e2e8f0] pt-3">
        <TrendIcon className={`h-4 w-4 ${trend.color}`} />
        <span className={`text-xs font-medium ${trend.color}`}>{trend.label}</span>
        <span className="text-xs text-[#888888]">전월 대비</span>
      </div>
    </Card>
  );
}

// FilterBar Component
interface FilterBarProps {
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

function FilterBar({ activeTab, dateRange, setDateRange, searchQuery, setSearchQuery, sortBy, setSortBy, viewMode, setViewMode, onExport }: FilterBarProps) {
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
    <Card className="p-4 border-[#e2e8f0]">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888888]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="검색..."
            className="w-full border border-[#e2e8f0] bg-transparent py-2 pl-10 pr-4 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
          />
        </div>

        {/* Filters */}
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {/* Date Range */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | 'today' | 'week' | 'month' | 'quarter' | 'year')}
            className="border border-[#e2e8f0] bg-transparent px-3 py-2 text-sm text-[#1a1a1a] transition-colors focus:border-[#10b981] focus:outline-none"
          >
            {dateOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-[#e2e8f0] bg-transparent px-3 py-2 text-sm text-[#1a1a1a] transition-colors focus:border-[#10b981] focus:outline-none"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* View Mode */}
          <div className="flex items-center border border-[#e2e8f0]">
            <button
              onClick={() => setViewMode('card')}
              className={`px-3 py-1.5 text-sm transition-colors ${viewMode === 'card' ? 'bg-[#10b981] text-white' : 'text-[#6b6b6b] hover:text-[#10b981]'}`}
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
              className={`px-3 py-1.5 text-sm transition-colors ${viewMode === 'table' ? 'bg-[#10b981] text-white' : 'text-[#6b6b6b] hover:text-[#10b981]'}`}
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

function AssetTableRow({ item }: { item: Asset; index: number }) {
  return (
    <tr className="border-b border-[#e2e8f0] transition-colors last:border-0 hover:bg-[#fafafa]">
      <td className="px-4 py-3 text-sm text-[#1a1a1a]">{item.name}</td>
      <td className="px-4 py-3 text-sm text-[#6b6b6b]">{item.type}</td>
      <td className="px-4 py-3 text-sm text-[#6b6b6b]">{item.address}</td>
      <td className="px-4 py-3">
        <Badge variant={item.status === 'active' ? 'low' : item.status === 'maintenance' ? 'medium' : 'high'}>
          {item.status === 'active' ? '활성' : item.status === 'maintenance' ? '점검' : '중단'}
        </Badge>
      </td>
    </tr>
  );
}

function ScanTableRow({ item }: { item: ScanResult; index: number }) {
  const score = item.score ?? 0;
  return (
    <tr className="border-b border-[#e2e8f0] transition-colors last:border-0 hover:bg-[#fafafa]">
      <td className="px-4 py-3 text-sm text-[#1a1a1a]">{item.originalName || item.fileName}</td>
      <td className="px-4 py-3 text-sm text-[#6b6b6b]">{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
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
interface GroupedReportViewProps {
  reports: Report[];
  assets: Asset[];
  onViewReport: (reportId: string) => void;
}

function GroupedReportView({ reports, assets, onViewReport }: GroupedReportViewProps) {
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
    draft: { icon: FileText, color: 'text-[#6b6b6b]', bg: 'bg-[#f5f5f5]', label: '초안' },
    published: { icon: CheckCircle, color: 'text-[#555555]', bg: 'bg-[#f5f5f5]', label: '게시됨' },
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
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[#e2e8f0]">
              <div className={`border p-2.5 ${typeColors.bg} ${typeColors.text} ${typeColors.border}`}>
                <span className="font-mono text-[12px] uppercase tracking-[0.08em]">{typeLabel}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-medium text-[#1a1a1a]">{assetName}</h3>
                  {lastScore != null && (
                    <span className={`border px-1.5 py-0.5 font-mono text-[12px] ${
                      lastScore >= 80 ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' :
                      lastScore >= 60 ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                      'border-[#dc2626]/30 bg-[#dc2626]/[0.06] text-[#dc2626]'
                    }`}>
                      {lastScore}점
                    </span>
                  )}
                </div>
                {asset && asset.address && (
                  <p className="text-xs text-[#888888] mt-0.5">{asset.address}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#888888]">{groupReports.length}개 보고서</span>
                {scores.length >= 2 && scores[0] != null && lastScore != null && (
                  lastScore > scores[0] ? (
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  ) : lastScore < scores[0] ? (
                    <TrendingDown className="w-4 h-4 text-red-600" />
                  ) : (
                    <Minus className="w-4 h-4 text-[#888888]" />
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
                        <div className="absolute bottom-0 left-1/2 top-4 w-px bg-[#ececec]" style={{ transform: 'translateX(-50%)' }} />
                      )}
                      {/* Score dot */}
                      <div className={`relative z-10 flex h-8 w-8 items-center justify-center border font-mono text-[12px] ${
                        score != null
                          ? score >= 80
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
                            : score >= 60
                              ? 'border-amber-500/30 bg-amber-500/10 text-amber-600'
                              : 'border-[#dc2626]/30 bg-[#dc2626]/10 text-[#dc2626]'
                          : `${status.bg} ${status.color} border-[#d1d5db]`
                      }`}>
                        {score != null ? score : <StatusIcon className="w-3.5 h-3.5" />}
                      </div>
                    </div>

                    {/* Report Card */}
                    <div className="flex-1 min-w-0 pt-1">
                      <Link
                        href={`/reports?id=${report.id}`}
                        onClick={(e) => { e.preventDefault(); onViewReport(report.id); }}
                        className="group block border border-[#e2e8f0] p-4 transition-colors hover:border-[#10b981]/40 hover:bg-[#fafafa]"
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
                              <h4 className="truncate text-sm font-medium text-[#1a1a1a] transition-colors group-hover:text-[#10b981]">
                                {report.title}
                              </h4>
                              <span className={`inline-flex shrink-0 items-center gap-1 border border-[#d9dde3] px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${status.bg} ${status.color}`}>
                                <StatusIcon className="h-2.5 w-2.5" />
                                {status.label}
                              </span>
                            </div>

                            {/* Content preview */}
                            {preview !== '내용 없음' && (
                              <p className="text-[12px] text-[#888888] mb-2 line-clamp-1">{preview}</p>
                            )}

                            {/* Lifecycle: Created by → Modified by → Approved by */}
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#9c9c9c] mb-1.5">
                              {report.user && (
                                <span className="flex items-center gap-1" title={`생성: ${report.user.name || report.user.email || ''}`}>
                                  <User className="w-2.5 h-2.5 text-[#9c9c9c]" />
                                  생성: <span className="text-[#6b6b6b] font-medium">{report.user.name || report.user.email?.split('@')[0] || '알 수 없음'}</span>
                                </span>
                              )}
                              {report.lastModifiedBy && report.lastModifiedBy.id !== report.user?.id && (
                                <span className="flex items-center gap-1" title={`수정: ${report.lastModifiedBy.name || report.lastModifiedBy.email || ''}`}>
                                  <User className="w-2.5 h-2.5 text-[#9c9c9c]" />
                                  수정: <span className="text-[#6b6b6b] font-medium">{report.lastModifiedBy.name || report.lastModifiedBy.email?.split('@')[0] || '알 수 없음'}</span>
                                </span>
                              )}
                              {report.approvedBy && (
                                <span className="flex items-center gap-1 text-[#6b6b6b]" title={`승인: ${report.approvedBy.name || report.approvedBy.email || ''}`}>
                                  <CheckCircle className="w-2.5 h-2.5" />
                                  승인: <span className="font-medium">{report.approvedBy.name || report.approvedBy.email?.split('@')[0] || '알 수 없음'}</span>
                                </span>
                              )}
                            </div>

                            {/* Meta row */}
                            <div className="flex items-center gap-3 text-[12px] text-[#9c9c9c]">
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
                                'border-[#dc2626]/30 bg-[#dc2626]/[0.06] text-[#dc2626]'
                              }`}>
                                {score}
                              </div>
                            ) : (
                              <div className={`flex h-10 w-10 items-center justify-center border border-[#e2e8f0] ${status.bg}`}>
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

function ReportsByTypeView({ reports }: { reports: Report[] }) {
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
              <div className={`border p-2 ${config?.bg || 'bg-[#f5f5f5]'} ${config?.color || 'text-[#6b6b6b]'} ${config?.border || 'border-[#d9dde3]'}`}>
                {config?.icon ? <config.icon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
              </div>
              <h3 className="text-sm font-medium text-[#1a1a1a]">{config?.label || type}</h3>
              <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">{typeReports.length}건</span>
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

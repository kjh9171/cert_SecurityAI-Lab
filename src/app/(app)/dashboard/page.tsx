'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { useRouter, usePathname } from '@/lib/router-navigation';
import { SecurityOverviewPanel } from '@/components/security/SecurityOverviewPanel';
import { ApprovalAutomationPanel } from '@/components/security/ApprovalAutomationPanel';
import { useSecurityStore } from '@/store/useSecurityStore';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  Gauge,
  ListChecks,
  Plus,
  ScanLine,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { QuickActionCard } from '@/components/ui/QuickActionCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonCard, Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';

// ─── Types ───────────────────────────────────────────────────────────────────

interface StatsData {
  totalAssets: number; totalScans: number; totalVulns: number;
  criticalIssues: number; highIssues: number; mediumIssues: number; lowIssues: number;
  avgScore: number;
}

interface AssetRow {
  id: string; name: string; type: string; address: string; os?: string;
  latestScan?: { timestamp: string; score: number; critical: number; high: number; medium: number; low: number };
}

interface ImmediateAction {
  id: string; title: string; description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  assets: string[]; cveId?: string; isOnboarding?: boolean;
}

interface TrendPoint {
  month: string; critical: number; high: number; medium: number; low: number;
}

interface ActivityEvent {
  id: string; type: string; action: string; target: string | null; createdAt: string;
}

interface ComplianceItem {
  standard: string; category: string; progress: number;
  totalItems: number; completedItems: number;
}

interface GapAnalysisSummary {
  totalItems: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  complianceRate: number;
  domainStats: Record<string, { total: number; compliant: number; partial: number; nonCompliant: number }>;
}

interface ManualSummary {
  totalManuals: number;
  finalizedCount: number;
  lastFinalizedAt: string | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_ICONS: Record<string, string> = {
  SERVER: '🖥️', NETWORK: '🌐', DATABASE: '🗄️', WEB: '📡', CLOUD: '☁️', ENDPOINT: '📱',
};

const SEV_CONFIG: Record<string, { label: string; hint: string }> = {
  critical: { label: '치명적', hint: '즉시 조치 필요' },
  high: { label: '높음', hint: '당일 처리 권장' },
  medium: { label: '보통', hint: '정기 점검 대상' },
  low: { label: '낮음', hint: '참고 사항' },
};

function scoreColor(s: number | null | undefined): string {
  if (s == null) return '#9CA3AF';
  return s < 60 ? '#E5484D' : s < 80 ? '#F59E0B' : '#10B981';
}

// ─── Shared bits ──────────────────────────────────────────────────────────────

function ScoreRing({ score, size = 112 }: { score: number; size?: number }) {
  const r = 46;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const c = scoreColor(pct);
  const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : 'C';

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="h-full w-full -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle
          cx="55" cy="55" r={r} fill="none" stroke={c} strokeWidth="6"
          strokeLinecap="butt" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[1.75rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{pct}</span>
        <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em]" style={{ color: c }}>
          {grade} 등급
        </span>
      </div>
    </div>
  );
}

function Card({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`border border-[#e2e8f0] bg-white p-5 transition-colors duration-300 ${
        onClick ? 'cursor-pointer hover:border-[#10b981]/50' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

function CardTitle({
  icon,
  label,
  action,
}: {
  icon?: React.ReactNode;
  label: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#e2e8f0] pb-3">
      <h3 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#666666]">
        {icon && <span className="text-[#7d7d7d]">{icon}</span>}
        {label}
      </h3>
      {action}
    </div>
  );
}

function SectionLink({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373] transition-colors duration-300 hover:text-[#10b981]"
    >
      {label}
      <ArrowRight className="h-3 w-3" />
    </button>
  );
}

// ─── Guide Modal ──────────────────────────────────────────────────────────────

function GuideModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg border border-[#e2e8f0] bg-white p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#e2e8f0] pb-4">
          <h3 className="flex items-center gap-2 text-[14px] font-medium text-[#1a1a1a]">
            <ShieldCheck className="h-4 w-4 text-[#737373]" />
            ISMS-P 및 보안 표준 가이드라인
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-7 w-7 items-center justify-center border border-[#e2e8f0] text-[#737373] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]"
          >
            <ChevronRight className="h-4 w-4 rotate-45" />
          </button>
        </div>

        <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1 text-[12px] leading-relaxed text-[#666666] break-keep">
          <div>
            <p className="mb-1 font-medium text-[#4a4a4a]">1. 통제 수립의 개요 (ISMS-P 인증 기준)</p>
            <p className="text-[#737373]">
              KISA 가이드에 따르면 모든 웹서비스 및 핵심 인프라 서버는 허가되지 않은 포트 접근을
              차단하고, 포트 스캔 및 패키지 보안 위협을 실시간 추적해야 합니다.
            </p>
          </div>
          <div>
            <p className="mb-1 font-medium text-[#4a4a4a]">2. 권장 패치 및 정기 검사 수칙</p>
            <ul className="list-disc space-y-1.5 pl-5 text-[#737373]">
              <li>SSH Root 로그인 차단 및 암호 키 교체 주기(90일) 설정</li>
              <li>Apache, Nginx 등 웹 서비스 데몬 프로세스의 최신 보안 업데이트 상시 적용</li>
              <li>사용하지 않는 디버깅 포트(예: 8080, 9000) 접근 제어 리스트(ACL) 등록</li>
              <li>웹 디렉터리 경로 상 파일 브라우징 권한 제거</li>
            </ul>
          </div>
          <div>
            <p className="mb-1 font-medium text-[#4a4a4a]">3. 등급 판정 기준 수치</p>
            <ul className="space-y-1 pl-1 text-[#737373]">
              <li><strong className="font-medium text-emerald-600/90">A 등급:</strong> 90점 이상 (적격 상태)</li>
              <li><strong className="font-medium text-amber-600/90">B 등급:</strong> 60점 ~ 89점 (취약성 일부 존재, 조치 권장)</li>
              <li><strong className="font-medium text-[#dc2626]">C 등급:</strong> 60점 미만 (보안 침해 우려 상태, 즉시 패치 필요)</li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-[#e2e8f0] pt-4">
          <Button variant="primary" onClick={onClose}>확인 완료</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Asset Modal ──────────────────────────────────────────────────────────────

function AssetModal({
  isOpen,
  onClose,
  assets,
  router,
}: {
  isOpen: boolean;
  onClose: () => void;
  assets: AssetRow[];
  router: ReturnType<typeof useRouter>;
}) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg border border-[#e2e8f0] bg-white p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#e2e8f0] pb-4">
          <h3 className="flex items-center gap-2 text-[14px] font-medium text-[#1a1a1a]">
            <Server className="h-4 w-4 text-[#737373]" />
            전체 등록 자산 현황
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-7 w-7 items-center justify-center border border-[#e2e8f0] text-[#737373] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]"
          >
            <ChevronRight className="h-4 w-4 rotate-45" />
          </button>
        </div>

        <div className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
          {assets.length === 0 ? (
            <EmptyState
              compact
              icon={<Server className="h-6 w-6" />}
              title="등록된 자산이 없습니다"
              description="자산을 등록하면 진단 이력을 여기에서 확인할 수 있습니다."
            />
          ) : (
            assets.map((asset) => {
              const scan = asset.latestScan;
              const hasScan = scan && scan.score > 0;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/assets?highlight=${asset.id}`);
                  }}
                  className="group flex w-full items-center justify-between gap-3 border border-[#e2e8f0] bg-transparent p-3.5 text-left transition-colors duration-300 hover:border-[#10b981]/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-base">{TYPE_ICONS[asset.type] || '🖥️'}</span>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[#3a3a3a] transition-colors group-hover:text-[#10b981]">
                        {asset.name}
                      </p>
                      <p className="truncate font-mono text-[10px] text-[#888888]">
                        {asset.os || asset.address}
                      </p>
                    </div>
                  </div>
                  {hasScan ? (
                    <span
                      className="shrink-0 border px-2 py-1 font-mono text-[11px]"
                      style={{ color: scoreColor(scan!.score), borderColor: `${scoreColor(scan!.score)}40` }}
                    >
                      {scan!.score}점
                    </span>
                  ) : (
                    <span className="shrink-0 border border-amber-500/25 px-2 py-0.5 font-mono text-[10px] text-amber-600/80">
                      미진단
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="mt-5 flex justify-end border-t border-[#e2e8f0] pt-4">
          <Button variant="ghost" onClick={onClose}>닫기</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Notification Widget ──────────────────────────────────────────────────────

function NotificationWidget() {
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<
    { id: string; title: string; message: string; read: boolean; createdAt: string; type: string; priority: string }[]
  >([]);
  const [filter, setFilter] = useState<'all' | 'plan' | 'role'>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    setLoading(true);
    let url = '/api/notifications';
    if (filter === 'plan' && session.user.plan) url += `?plan=${session.user.plan}`;
    else if (filter === 'role' && session.user.role) url += `?role=${session.user.role}`;

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (data.notifications) setNotifications(data.notifications.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session, filter]);

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read', notificationId }),
      });
      setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)));
    } catch {
      /* ignore */
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read-all' }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['all', 'plan', 'role'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors duration-300 ${
                filter === f
                  ? 'border-[#10b981] text-[#0f172a]'
                  : 'border-transparent text-[#888888] hover:border-[#10b981]/30 hover:text-[#10b981]/60'
              }`}
            >
              {f === 'all' ? '전체' : f === 'plan' ? '플랜별' : '역할별'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={markAllAsRead}
          className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#737373] transition-colors duration-300 hover:text-[#10b981]"
        >
          전체 읽음
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          compact
          icon={<Bell className="h-6 w-6" />}
          title="알림이 없습니다"
          description="새로운 알림이 오면 여기에 표시됩니다."
        />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-3 border p-3 transition-colors duration-300 ${
                n.read
                  ? 'border-[#e2e8f0] bg-transparent'
                  : 'border-[#d1d5db] bg-[#fafafa] hover:bg-[#f5f5f5]'
              }`}
            >
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 ${
                  n.read
                    ? 'bg-[#e5e5e5]'
                    : n.priority === 'high'
                      ? 'bg-[#dc2626]'
                      : n.priority === 'medium'
                        ? 'bg-amber-400'
                        : 'bg-[#9c9c9c]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className={`break-keep text-[12px] ${n.read ? 'text-[#737373]' : 'font-medium text-[#3a3a3a]'}`}>
                    {n.title}
                  </p>
                  <span className="shrink-0 font-mono text-[10px] text-[#929292]">
                    {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-[#888888]">{n.message}</p>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markAsRead(n.id)}
                    className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#737373] transition-colors duration-300 hover:text-[#10b981]"
                  >
                    읽음으로 표시
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {session?.user && (
        <div className="border border-[#e2e8f0] p-3">
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">
            현재 플랜: <span className="text-[#555555]">{session.user.plan}</span>
          </p>
          {session.user.plan === 'FREE' && (
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600/70" />
              <p className="break-keep text-[11px] leading-relaxed text-[#7d7d7d]">
                Pro 플랜 업그레이드 시 갭분석·PDF 보고서·팀 협업을 이용할 수 있습니다.
              </p>
            </div>
          )}
          {session.user.plan === 'PRO' && (
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#737373]" />
              <p className="break-keep text-[11px] leading-relaxed text-[#7d7d7d]">
                Enterprise 플랜으로 전체 기능과 전용 지원을 이용할 수 있습니다.
              </p>
            </div>
          )}
          {(session.user.role === 'ADMIN' || session.user.role === 'MANAGER') && (
            <div className="mt-2 flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600/70" />
              <p className="break-keep text-[11px] leading-relaxed text-[#7d7d7d]">
                관리자 페이지에서 회원·결제·설정을 관리할 수 있습니다.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Next Steps (onboarding / progress) ───────────────────────────────────────

interface Step {
  label: string;
  description: string;
  href: string;
  done: boolean;
}

function NextStepsCard({ steps, onShowGuide }: { steps: Step[]; onShowGuide: () => void }) {
  const router = useRouter();
  const doneCount = steps.filter((s) => s.done).length;
  const total = steps.length;
  const pct = Math.round((doneCount / total) * 100);
  const nextStep = steps.find((s) => !s.done);
  const allDone = !nextStep;

  return (
    <Card>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        {/* 진행률 */}
        <div className="flex items-center gap-4 lg:w-64 lg:shrink-0">
          <div className="relative h-20 w-20 shrink-0">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="15.915" fill="none" stroke="#e2e8f0" strokeWidth="2" />
              <circle
                cx="18" cy="18" r="15.915" fill="none" stroke="#10B981" strokeWidth="2"
                strokeLinecap="butt"
                strokeDasharray={`${pct} 100`} strokeDashoffset="25"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[1.25rem] font-medium leading-none text-[#1a1a1a]">{doneCount}</span>
              <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">/ {total} 단계</span>
            </div>
          </div>
          <div className="min-w-0">
            <p className="break-keep text-[13px] font-medium text-[#3a3a3a]">ISMS-P 대응 준비</p>
            <p className="mt-1 break-keep text-[11px] leading-relaxed text-[#7d7d7d]">
              {allDone
                ? '모든 단계를 완료했습니다. 지속적인 점검을 권장합니다.'
                : `다음 단계를 완료하면 준비도가 높아집니다.`}
            </p>
            <button
              type="button"
              onClick={onShowGuide}
              className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#737373] transition-colors duration-300 hover:text-[#10b981]"
            >
              <ShieldCheck className="h-3 w-3" />
              KISA 가이드 보기
            </button>
          </div>
        </div>

        {/* 단계 목록 */}
        <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, i) => {
            const isNext = nextStep === step;
            return (
              <button
                key={step.label}
                type="button"
                onClick={() => router.push(step.href)}
                className={`group flex items-start gap-3 border p-3 text-left transition-colors duration-300 ${
                  step.done
                    ? 'border-[#e2e8f0] bg-[#fafafa]'
                    : isNext
                      ? 'border-[#c0c0c0] bg-[#f7f7f7]'
                      : 'border-[#e2e8f0] hover:border-[#10b981]/40'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center border font-mono text-[10px] ${
                    step.done
                      ? 'border-emerald-500/30 text-emerald-600/80'
                      : isNext
                        ? 'border-[#10b981] text-[#0f172a]'
                        : 'border-[#d9dde3] text-[#888888]'
                  }`}
                >
                  {step.done ? <CheckCircle2 className="h-3 w-3" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block break-keep text-[11px] font-medium ${step.done ? 'text-[#6b6b6b]' : 'text-[#404040]'}`}>
                    {step.label}
                    {isNext && (
                      <span className="ml-1.5 border border-[#d1d5db] px-1 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-[#666666]">
                        다음
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block break-keep text-[10px] leading-snug text-[#929292]">
                    {step.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

// ─── Main dashboard body ──────────────────────────────────────────────────────

function MainDashboardSection({
  stats,
  assets,
  trend,
  compliance,
  router,
  onShowGuide,
  onShowAssets,
  gapAnalysis,
  manualSummary,
}: {
  stats: StatsData | null;
  assets: AssetRow[];
  trend: TrendPoint[];
  compliance: ComplianceItem[];
  router: ReturnType<typeof useRouter>;
  onShowGuide: () => void;
  onShowAssets: () => void;
  gapAnalysis: GapAnalysisSummary | null;
  manualSummary: ManualSummary | null;
}) {
  const s = stats;

  const steps: Step[] = [
    {
      label: '자산 등록',
      description: '진단할 서버·장비를 등록합니다',
      href: '/assets',
      done: (s?.totalAssets ?? 0) > 0,
    },
    {
      label: '보안 진단',
      description: '진단 스크립트를 실행합니다',
      href: '/scan',
      done: (s?.totalScans ?? 0) > 0,
    },
    {
      label: '결과 확인',
      description: '취약점과 보고서를 확인합니다',
      href: '/reports',
      done: (s?.totalScans ?? 0) > 0,
    },
    {
      label: '갭분석',
      description: 'ISMS-P 이행 현황을 분석합니다',
      href: '/gap',
      done: !!gapAnalysis && gapAnalysis.totalItems > 0,
    },
    {
      label: '운영명세서',
      description: '승인된 명세서를 작성합니다',
      href: '/gap',
      done: !!manualSummary && manualSummary.finalizedCount > 0,
    },
  ];

  const severityStats = [
    { key: 'critical' as const, value: s?.criticalIssues ?? 0, tone: 'critical' as const },
    { key: 'high' as const, value: s?.highIssues ?? 0, tone: 'warning' as const },
    { key: 'medium' as const, value: s?.mediumIssues ?? 0, tone: 'info' as const },
    { key: 'low' as const, value: s?.lowIssues ?? 0, tone: 'default' as const },
  ];

  return (
    <div className="space-y-5">
      <NextStepsCard steps={steps} onShowGuide={onShowGuide} />

      {/* 개요: 점수 + 심각도 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 종합 점수 */}
        <Card
          onClick={() => router.push('/scan')}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                종합 보안 점수
              </p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-[2.75rem] font-medium leading-none tracking-[-0.04em] text-[#1a1a1a]">
                  {s?.avgScore ?? 0}
                </span>
                <span className="font-mono text-[11px] text-[#888888]">/ 100</span>
              </div>
              <p className="mt-2 break-keep text-[11px] leading-relaxed text-[#7d7d7d]">
                {s && s.avgScore >= 80
                  ? '양호한 보안 수준입니다.'
                  : s && s.avgScore >= 60
                    ? '일부 취약점에 조치가 필요합니다.'
                    : '즉시 점검과 조치가 필요합니다.'}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 border border-[#d9dde3] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#6b6b6b]">
                <ShieldCheck className="h-3 w-3" />
                KISA ISMS-P 기준
              </span>
            </div>
            <ScoreRing score={s?.avgScore ?? 0} />
          </div>
        </Card>

        {/* 심각도 카드 */}
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          {severityStats.map(({ key, value, tone }) => {
            const cfg = SEV_CONFIG[key];
            return (
              <StatCard
                key={key}
                label={cfg.label}
                value={value}
                hint={cfg.hint}
                tone={tone}
                onClick={() => router.push(`/scan?severity=${key}`)}
                icon={
                  key === 'critical' || key === 'high' ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : key === 'medium' ? (
                    <Activity className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )
                }
              />
            );
          })}
        </div>
      </div>

      {/* 빠른 실행 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <QuickActionCard
          icon={<ScanLine className="h-5 w-5" />}
          title="보안 진단하기"
          description="서버·네트워크 취약점 점검"
          href="/scan"
          tone="cyan"
        />
        <QuickActionCard
          icon={<Server className="h-5 w-5" />}
          title="자산 등록하기"
          description="진단 대상 인프라 관리"
          href="/assets"
          tone="blue"
        />
        <QuickActionCard
          icon={<ClipboardList className="h-5 w-5" />}
          title="갭분석하기"
          description="ISMS-P 이행 현황 분석"
          href="/gap"
          tone="amber"
        />
        <QuickActionCard
          icon={<FileText className="h-5 w-5" />}
          title="통합보고서"
          description="종합 진단 결과서 발행"
          href="/unified-report"
          tone="purple"
        />
      </div>

      {/* 추이 + 갭분석 요약 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardTitle
            icon={<Activity className="h-4 w-4" />}
            label="월별 취약점 추이"
            action={<span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">최근 6개월</span>}
          />
          <div className="space-y-2.5">
            {trend.map((d, i) => {
              const total = d.critical + d.high + d.medium + d.low;
              const maxVal = Math.max(...trend.map((t) => t.critical + t.high + t.medium + t.low), 1);
              const month = d.month.split('-')[1] + '월';
              const isCurrent = i === trend.length - 1;
              return (
                <button
                  key={d.month}
                  type="button"
                  onClick={() => router.push(`/scan?month=${d.month}`)}
                  className="group flex w-full items-center gap-3"
                >
                  <span
                    className={`w-10 shrink-0 text-right font-mono text-[10px] ${
                      isCurrent ? 'text-[#4a4a4a]' : 'text-[#888888] group-hover:text-[#10b981]/60'
                    } transition-colors duration-300`}
                  >
                    {month}
                  </span>
                  <div className="flex h-4 flex-1 overflow-hidden bg-[#f7f7f7]">
                    {d.critical > 0 && (
                      <div style={{ width: `${(d.critical / maxVal) * 100}%` }} className="h-full bg-[#dc2626]/75" />
                    )}
                    {d.high > 0 && (
                      <div style={{ width: `${(d.high / maxVal) * 100}%` }} className="h-full bg-amber-500/70" />
                    )}
                    {d.medium > 0 && (
                      <div style={{ width: `${(d.medium / maxVal) * 100}%` }} className="h-full bg-[#c4c4c4]" />
                    )}
                    {d.low > 0 && (
                      <div style={{ width: `${(d.low / maxVal) * 100}%` }} className="h-full bg-[#e5e5e5]" />
                    )}
                    {total === 0 && <div className="h-full w-full bg-[#f3f3f3]" />}
                  </div>
                  <span className="w-10 shrink-0 text-left font-mono text-[10px] text-[#737373] transition-colors duration-300 group-hover:text-[#10b981]/70">
                    {total}건
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#e2e8f0] pt-3 font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-[#dc2626]/75" /> 치명</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-amber-500/70" /> 높음</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-[#c4c4c4]" /> 보통</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-[#e5e5e5]" /> 낮음</span>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardTitle
            icon={<ClipboardList className="h-4 w-4" />}
            label="운영명세서 & 갭분석 요약"
            action={
              gapAnalysis ? (
                <span className="border border-[#d9dde3] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#666666]">
                  이행률 {gapAnalysis.complianceRate}%
                </span>
              ) : (
                <span className="border border-[#e2e8f0] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">
                  데이터 없음
                </span>
              )
            }
          />

          {gapAnalysis ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative h-24 w-24 shrink-0">
                  <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                    <circle cx="18" cy="18" r="15.915" fill="none" stroke="#e2e8f0" strokeWidth="2" />
                    {gapAnalysis.totalItems > 0 && (
                      <>
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#10B981" strokeWidth="2"
                          strokeDasharray={`${(gapAnalysis.compliant / gapAnalysis.totalItems) * 100} 100`}
                          strokeDashoffset="25" />
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F59E0B" strokeWidth="2"
                          strokeDasharray={`${(gapAnalysis.partial / gapAnalysis.totalItems) * 100} 100`}
                          strokeDashoffset={`${25 - (gapAnalysis.compliant / gapAnalysis.totalItems) * 100}`} />
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#E5484D" strokeWidth="2"
                          strokeDasharray={`${(gapAnalysis.nonCompliant / gapAnalysis.totalItems) * 100} 100`}
                          strokeDashoffset={`${25 - ((gapAnalysis.compliant + gapAnalysis.partial) / gapAnalysis.totalItems) * 100}`} />
                      </>
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[1.1rem] font-medium leading-none text-[#1a1a1a]">{gapAnalysis.complianceRate}%</span>
                    <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#888888]">이행률</span>
                  </div>
                </div>

                <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                  <MiniStat label="이행" value={gapAnalysis.compliant} tone="text-emerald-600/90" />
                  <MiniStat label="미흡" value={gapAnalysis.partial} tone="text-amber-600/90" />
                  <MiniStat label="미이행" value={gapAnalysis.nonCompliant} tone="text-[#dc2626]" />
                  <MiniStat label="미평가" value={gapAnalysis.notAssessed} tone="text-[#7d7d7d]" />
                </div>
              </div>

              <div className="border border-[#e2e8f0] p-3">
                <p className="mb-2.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#888888]">
                  도메인별 이행 현황
                </p>
                <div className="space-y-2.5">
                  {Object.entries(gapAnalysis.domainStats).slice(0, 5).map(([domain, d]) => {
                    const total = d.compliant + d.partial + d.nonCompliant;
                    const rate = total > 0 ? Math.round(((d.compliant + d.partial * 0.5) / total) * 100) : 0;
                    return (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => router.push('/gap')}
                        className="group block w-full"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] text-[#666666] transition-colors duration-300 group-hover:text-[#10b981]/80">
                            {domain}
                          </span>
                          <span className="font-mono text-[10px] text-[#888888]">{rate}%</span>
                        </div>
                        <div className="h-1 overflow-hidden bg-[#f3f3f3]">
                          <div
                            className="h-full transition-all duration-500"
                            style={{
                              width: `${rate}%`,
                              background: rate >= 80 ? '#10B981' : rate >= 60 ? '#F59E0B' : '#E5484D',
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => router.push('/gap')}
                className="flex w-full items-center justify-between border border-[#e2e8f0] p-3 text-left transition-colors duration-300 hover:border-[#10b981]/50"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#d9dde3]">
                    <FileText className="h-3.5 w-3.5 text-[#6b6b6b]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block break-keep text-[12px] font-medium text-[#4a4a4a]">운영명세서</span>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">
                      {manualSummary?.finalizedCount || 0}건 승인 완료
                    </span>
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[9px] uppercase tracking-[0.08em] text-[#7d7d7d]">
                  상세 보기
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            </div>
          ) : (
            <EmptyState
              icon={<ClipboardList className="h-8 w-8" />}
              title="갭분석 데이터가 없습니다"
              description="갭분석을 시작하면 ISMS-P 이행 현황이 여기에 표시됩니다."
              action={
                <Button variant="primary" onClick={() => router.push('/gap')}>
                  갭분석 시작하기
                </Button>
              }
            />
          )}
        </Card>
      </div>

      {/* 자산 + 컴플라이언스 + 진단 결과 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardTitle
            icon={<Server className="h-4 w-4" />}
            label="자산 현황"
            action={
              <SectionLink onClick={onShowAssets} label="전체 보기" />
            }
          />
          <div className="space-y-1">
            {assets.slice(0, 4).map((a) => {
              const scan = a.latestScan;
              const hasScan = scan && scan.score > 0;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => router.push(`/assets?highlight=${a.id}`)}
                  className="group flex w-full items-center justify-between gap-2 border-b border-[#f0f0f0] py-2.5 text-left transition-colors duration-300 last:border-b-0 hover:bg-[#fafafa]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 text-base">{TYPE_ICONS[a.type] || '🖥️'}</span>
                    <div className="min-w-0">
                      <span className="block truncate text-[12px] font-medium text-[#4a4a4a] transition-colors duration-300 group-hover:text-[#10b981]">
                        {a.name}
                      </span>
                      <span className="block truncate font-mono text-[10px] text-[#929292]">
                        {a.os || a.address}
                      </span>
                    </div>
                  </div>
                  {hasScan ? (
                    <span className="shrink-0 font-mono text-[11px]" style={{ color: scoreColor(scan!.score) }}>
                      {scan!.score}점
                    </span>
                  ) : (
                    <span className="shrink-0 border border-amber-500/25 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-amber-600/80">
                      미진단
                    </span>
                  )}
                </button>
              );
            })}
            {assets.length === 0 && (
              <EmptyState
                compact
                icon={<Server className="h-6 w-6" />}
                title="등록된 자산이 없습니다"
                description="자산을 등록하고 첫 진단을 시작해 보세요."
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => router.push('/assets')}
            className="mt-3 flex w-full items-center justify-center gap-1.5 border border-[#e2e8f0] py-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d] transition-colors duration-300 hover:border-[#10b981]/50 hover:text-[#10b981]"
          >
            <Plus className="h-3.5 w-3.5" />
            자산 등록하러 가기
          </button>
        </Card>

        <Card>
          <CardTitle
            icon={<ShieldCheck className="h-4 w-4" />}
            label="컴플라이언스"
            action={<SectionLink onClick={() => router.push('/checklist')} label="자가진단" />}
          />
          <div className="space-y-5">
            {compliance.length > 0 ? (
              compliance.map((c) => (
                <div key={c.standard + c.category} className="group">
                  <div className="mb-1.5 flex justify-between font-mono text-[10px] uppercase tracking-[0.06em]">
                    <span className="truncate text-[#6b6b6b] transition-colors duration-300 group-hover:text-[#10b981]/70">
                      {c.category}
                    </span>
                    <span
                      className={
                        c.progress >= 80
                          ? 'text-emerald-600/90'
                          : c.progress >= 50
                            ? 'text-amber-600/90'
                            : 'text-[#dc2626]'
                      }
                    >
                      {c.progress}%
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden bg-[#f3f3f3]">
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: `${c.progress}%`,
                        background:
                          c.progress >= 80
                            ? '#10B981'
                            : c.progress >= 50
                              ? '#F59E0B'
                              : '#E5484D',
                      }}
                    />
                  </div>
                  <p className="mt-1 break-keep font-mono text-[9px] uppercase tracking-[0.06em] text-[#9c9c9c]">
                    ISMS-P · {c.completedItems}/{c.totalItems} 항목
                  </p>
                </div>
              ))
            ) : (
              <EmptyState
                compact
                icon={<ListChecks className="h-6 w-6" />}
                title="체크리스트가 없습니다"
                description="보안 자가진단을 진행하면 진행률이 표시됩니다."
                action={
                  <Button variant="outline" size="sm" onClick={() => router.push('/checklist')}>
                    자가진단 시작
                  </Button>
                }
              />
            )}
          </div>
        </Card>

        <Card>
          <CardTitle
            icon={<Gauge className="h-4 w-4" />}
            label="진단 분석 결과"
          />
          {assets.some((a) => a.latestScan && a.latestScan.score > 0) ? (
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-2">
                {(['critical', 'high', 'medium', 'low'] as const).map((sev) => {
                  const total = assets.reduce((sum, a) => sum + ((a.latestScan?.[sev] as number) || 0), 0);
                  const cfg = SEV_CONFIG[sev];
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => router.push(`/scan?severity=${sev}`)}
                      className="border border-[#e2e8f0] p-3 text-center transition-colors duration-300 hover:border-[#10b981]/50"
                    >
                      <div
                        className={`text-[1.1rem] font-medium leading-none ${
                          sev === 'critical'
                            ? 'text-[#dc2626]'
                            : sev === 'high'
                              ? 'text-amber-600/90'
                              : sev === 'medium'
                                ? 'text-[#555555]'
                                : 'text-[#7d7d7d]'
                        }`}
                      >
                        {total}
                      </div>
                      <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="max-h-[180px] space-y-1.5 overflow-y-auto">
                {assets
                  .filter((a) => a.latestScan && a.latestScan.score > 0)
                  .slice(0, 4)
                  .map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => router.push(`/assets?highlight=${a.id}`)}
                      className="group flex w-full items-center justify-between gap-2 border border-[#e2e8f0] p-2.5 text-left transition-colors duration-300 hover:border-[#10b981]/50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 text-base">{TYPE_ICONS[a.type] || '🖥️'}</span>
                        <span className="truncate text-[11px] text-[#555555] transition-colors duration-300 group-hover:text-[#10b981]">
                          {a.name}
                        </span>
                      </div>
                      <span
                        className="shrink-0 font-mono text-[11px]"
                        style={{ color: scoreColor(a.latestScan!.score) }}
                      >
                        {a.latestScan!.score}점
                      </span>
                    </button>
                  ))}
              </div>

              <button
                type="button"
                onClick={() => router.push('/reports')}
                className="flex w-full items-center justify-center gap-1 border border-[#e2e8f0] py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d] transition-colors duration-300 hover:border-[#10b981]/50 hover:text-[#10b981]"
              >
                전체 보고서 보기
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <EmptyState
              compact
              icon={<Activity className="h-6 w-6" />}
              title="아직 진단 결과가 없습니다"
              description="보안 진단을 실행하면 분석 결과가 표시됩니다."
              action={
                <Button variant="outline" size="sm" onClick={() => router.push('/scan')}>
                  진단 시작하기
                </Button>
              }
            />
          )}
        </Card>
      </div>

      {/* 알림 */}
      <Card>
        <CardTitle
          icon={<Bell className="h-4 w-4" />}
          label="알림"
          action={<SectionLink onClick={() => router.push('/inquiry')} label="전체 보기" />}
        />
        <NotificationWidget />
      </Card>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="border border-[#e2e8f0] p-2.5 text-center">
      <span className={`font-mono text-[9px] uppercase tracking-[0.06em] ${tone}`}>{label}</span>
      <div className={`mt-1 text-[13px] font-medium ${tone}`}>{value}</div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { state: securityState, actions: securityActions } = useSecurityStore();

  const [stats, setStats] = useState<StatsData | null>(null);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [, setActions] = useState<ImmediateAction[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [, setActivity] = useState<ActivityEvent[]>([]);
  const [compliance, setCompliance] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysisSummary | null>(null);
  const [manualSummary, setManualSummary] = useState<ManualSummary | null>(null);

  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showAssetModal, setShowAssetModal] = useState(false);

  const fetchDashboard = useCallback(async () => {
    if (status !== 'authenticated' || !session?.user) return;
    try {
      const results = await Promise.allSettled([
        fetch('/api/dashboard/stats'),
        fetch('/api/dashboard/assets'),
        fetch('/api/dashboard/immediate-actions'),
        fetch('/api/dashboard/trend'),
        fetch('/api/dashboard/activity'),
        fetch('/api/dashboard/compliance'),
        fetch('/api/unified-view?tab=gap-summary'),
      ]);

      if (pathname === '/onboarding') return;

      const [statsRes, assetsRes, actionsRes, trendRes, activityRes, complianceRes, gapRes] = results;

      if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
        const d = await statsRes.value.json();
        const s = d.stats;
        if (s) {
          setStats({
            totalAssets: Number(s.total_assets || 0),
            totalScans: Number(s.total_scans || 0),
            totalVulns:
              Number(s.critical_issues || 0) +
              Number(s.high_issues || 0) +
              Number(s.medium_issues || 0) +
              Number(s.low_issues || 0),
            criticalIssues: Number(s.critical_issues || 0),
            highIssues: Number(s.high_issues || 0),
            mediumIssues: Number(s.medium_issues || 0),
            lowIssues: Number(s.low_issues || 0),
            avgScore: Number(s.average_score || 0),
          });
        }
      }
      if (assetsRes.status === 'fulfilled' && assetsRes.value.ok) {
        const d = await assetsRes.value.json();
        setAssets(d.assets || []);
      }
      if (actionsRes.status === 'fulfilled' && actionsRes.value.ok) {
        const d = await actionsRes.value.json();
        setActions(d.actions || []);
      }
      if (trendRes.status === 'fulfilled' && trendRes.value.ok) {
        const d = await trendRes.value.json();
        setTrend(d.trend || []);
      }
      if (activityRes.status === 'fulfilled' && activityRes.value.ok) {
        const d = await activityRes.value.json();
        setActivity(d.events || []);
      }
      if (complianceRes.status === 'fulfilled' && complianceRes.value.ok) {
        const d = await complianceRes.value.json();
        setCompliance(d.compliance || []);
      }
      if (gapRes.status === 'fulfilled' && gapRes.value.ok) {
        const d = await gapRes.value.json();
        if (d.gapSummary) {
          const domainStats: Record<
            string,
            { total: number; compliant: number; partial: number; nonCompliant: number }
          > = {};
          (d.gapDetail || []).forEach((item: { control?: { domain?: string }; gap?: { status?: string } }) => {
            const domain = item.control?.domain || '기타';
            if (!domainStats[domain]) {
              domainStats[domain] = { total: 0, compliant: 0, partial: 0, nonCompliant: 0 };
            }
            domainStats[domain].total++;
            if (item.gap?.status === 'Y') domainStats[domain].compliant++;
            else if (item.gap?.status === 'P') domainStats[domain].partial++;
            else if (item.gap?.status === 'N') domainStats[domain].nonCompliant++;
          });
          setGapAnalysis({
            totalItems: d.gapSummary.totalItems || 0,
            compliant: d.gapSummary.compliant || 0,
            partial: d.gapSummary.partial || 0,
            nonCompliant: d.gapSummary.nonCompliant || 0,
            na: d.gapSummary.na || 0,
            notAssessed: d.gapSummary.notAssessed || 0,
            complianceRate: d.gapSummary.complianceRate || 0,
            domainStats,
          });
        }
        if (d.manuals) {
          setManualSummary({
            totalManuals: d.manuals.length || 0,
            finalizedCount: d.manuals.filter((m: { finalization?: { status?: string } }) => m.finalization?.status === 'approved').length,
            lastFinalizedAt:
              d.manuals.find((m: { finalization?: { status?: string; approvedAt?: string | null } }) => m.finalization?.status === 'approved')?.finalization
                ?.approvedAt || null,
          });
        }
      }
    } catch (e) {
      console.error('[Dashboard Error]', e);
    } finally {
      setLoading(false);
    }
  }, [session, pathname, status]);

  useEffect(() => {
    if (status === 'authenticated') fetchDashboard();
  }, [status, fetchDashboard]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin border border-[#d9dde3] border-t-white" />
          <p className="break-keep font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">대시보드를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    if (typeof window !== 'undefined') window.location.href = '/auth/login';
    return null;
  }

  const isEmpty = !!stats && stats.totalAssets === 0;

  if (!loading && isEmpty) {
    return (
      <>
        <PageHeader
          eyebrow="DASHBOARD"
          title={`${session.user.name || '사용자'}님, 첫 진단을 시작해 보세요`}
          description="자산을 등록하고 보안 진단을 실행하면 대시보드에 종합 현황이 표시됩니다."
          actions={
            <>
              <Button variant="ghost" onClick={() => securityActions.loadDemoData()}>
                데모 데이터
              </Button>
              <Button variant="outline" onClick={() => router.push('/assets')}>
                자산 등록
              </Button>
              <Button variant="primary" onClick={() => router.push('/scan')}>
                <ScanLine className="h-4 w-4" />
                진단 시작하기
              </Button>
            </>
          }
        />

        {securityState.assets.length > 0 ? (
          <div className="mt-6 space-y-6">
            <SecurityOverviewPanel />
            <ApprovalAutomationPanel />
          </div>
        ) : (
          <>
            <EmptyState
              icon={<ShieldCheck className="h-10 w-10" />}
              title="아직 진단된 인프라가 없습니다"
              description="아래 순서대로 진행하면 몇 분 안에 첫 진단 결과를 확인할 수 있습니다."
              className="mt-8"
            />

            <div className="mx-auto mt-4 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { n: 1, title: '자산 등록', desc: '서버·네트워크 정보를 등록합니다', href: '/assets' },
                { n: 2, title: '진단 스크립트 실행', desc: '제공된 스크립트로 점검을 수행합니다', href: '/scan' },
                { n: 3, title: '결과 업로드', desc: '결과를 업로드하면 AI가 분석합니다', href: '/scan' },
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => router.push(s.href)}
                  className="group flex items-start gap-3 rounded-lg border border-[#e2e8f0] bg-white p-4 text-left transition-colors duration-300 hover:border-[#10b981]/50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#e2e8f0] font-mono text-[11px] text-[#6b6b6b]">
                    {s.n}
                  </span>
                  <span className="min-w-0">
                    <span className="block break-keep text-[13px] font-medium text-[#404040] transition-colors duration-300 group-hover:text-[#10b981]">
                      {s.title}
                    </span>
                    <span className="mt-0.5 block break-keep text-[11px] leading-relaxed text-[#888888]">{s.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </>
    );
  }

  return (
    <>
      <GuideModal isOpen={showGuideModal} onClose={() => setShowGuideModal(false)} />
      <AssetModal
        isOpen={showAssetModal}
        onClose={() => setShowAssetModal(false)}
        assets={assets}
        router={router}
      />

      <PageHeader
        eyebrow="DASHBOARD"
        title={`${session.user.name || '사용자'}님의 보안 현황`}
        description="인프라 취약점 진단과 ISMS-P 준수 상태를 한눈에 확인하세요."
        actions={
          <>
            <span className="hidden items-center gap-1.5 border border-[#e2e8f0] px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d] sm:inline-flex">
              <CalendarDays className="h-3.5 w-3.5" />
              {new Date().toLocaleDateString('ko-KR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'short',
              })}
            </span>
            <Button variant="ghost" onClick={() => securityActions.loadDemoData()}>
              데모 데이터
            </Button>
            <Button variant="outline" onClick={() => router.push('/assets')}>
              <Plus className="h-4 w-4" />
              자산 등록
            </Button>
            <Button variant="primary" onClick={() => router.push('/scan')}>
              <ScanLine className="h-4 w-4" />
              보안 진단
            </Button>
          </>
        }
      />

      {securityState.assets.length > 0 && (
        <div className="mt-6 space-y-6">
          <SecurityOverviewPanel />
          <ApprovalAutomationPanel />
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-5">
          <SkeletonCard />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <SkeletonCard />
            <div className="lg:col-span-2 grid grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-28" />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <SkeletonCard className="lg:col-span-5" lines={5} />
            <SkeletonCard className="lg:col-span-7" lines={4} />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <MainDashboardSection
            stats={stats}
            assets={assets}
            trend={trend}
            compliance={compliance}
            router={router}
            onShowGuide={() => setShowGuideModal(true)}
            onShowAssets={() => setShowAssetModal(true)}
            gapAnalysis={gapAnalysis}
            manualSummary={manualSummary}
          />
        </div>
      )}
    </>
  );
}

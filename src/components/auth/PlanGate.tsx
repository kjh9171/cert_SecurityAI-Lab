'use client';

import { useSession } from 'next-auth/react';
import { Crown, ArrowRight, Shield } from 'lucide-react';
import { hasFeature, PLAN_LABELS, PLAN_PRICES, getRequiredPlan } from '@/lib/plan-features';
import type { PlanType } from '@/lib/plan-features';
import Link from 'next/link';

type PlanFeatureKey = 'maxDiagnosisPerMonth' | 'maxAssets' | 'aiAnalysis' | 'zeroDayScanning' | 'pdfDownload' | 'apiAccess' | 'prioritySupport' | 'advancedReports' | 'gapAnalysis' | 'operationStatement';

interface PlanGateProps {
  feature: PlanFeatureKey;
  fallback?: React.ReactNode;
  children: React.ReactNode;
  showUpgrade?: boolean;
}

export function PlanGate({ feature, fallback, children, showUpgrade = true }: PlanGateProps) {
  const { data: session } = useSession();
  const plan = (session?.user as any)?.plan || 'FREE';
  const allowed = hasFeature(plan, feature);

  if (allowed) return <>{children}</>;

  if (fallback) return <>{fallback}</>;

  if (!showUpgrade) return null;

  const requiredPlan = getRequiredPlan(feature);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      <div className="w-12 h-12 rounded-full bg-cyan-900/30 flex items-center justify-center mx-auto mb-4">
        <Crown className="h-6 w-6 text-cyan-400" />
      </div>
      <h3 className="text-sm font-medium text-white mb-2">플랜 업그레이드 필요</h3>
      <p className="text-xs text-slate-400 mb-1">
        <strong className="text-cyan-400">{PLAN_LABELS[plan as PlanType]}</strong> 플랜에서는 이 기능을 사용할 수 없습니다.
      </p>
      {requiredPlan && (
        <p className="text-xs text-slate-500 mb-4">
          <strong className="text-yellow-400">{PLAN_LABELS[requiredPlan]}</strong> 플랜 이상으로 업그레이드하세요
          {PLAN_PRICES[requiredPlan] > 0 && ` (월 ${PLAN_PRICES[requiredPlan].toLocaleString()}원)`}
        </p>
      )}
      <Link href="/billing"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors">
        <Crown className="h-3.5 w-3.5" /> 플랜 업그레이드 <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

interface RoleGateProps {
  roles: string[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function RoleGate({ roles, fallback, children }: RoleGateProps) {
  const { data: session } = useSession();
  const role = (session?.user as any)?.role || 'USER';
  const allowed = roles.includes(role);

  if (allowed) return <>{children}</>;

  if (fallback) return <>{fallback}</>;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      <div className="w-12 h-12 rounded-full bg-purple-900/30 flex items-center justify-center mx-auto mb-4">
        <Shield className="h-6 w-6 text-purple-400" />
      </div>
      <h3 className="text-sm font-medium text-white mb-2">접근 권한 없음</h3>
      <p className="text-xs text-slate-400">이 페이지에 접근할 권한이 없습니다. 관리자에게 문의하세요.</p>
    </div>
  );
}

interface PlanBadgeProps {
  plan?: string;
}

export function PlanBadge({ plan }: PlanBadgeProps) {
  const { data: session } = useSession();
  const p = plan || (session?.user as any)?.plan || 'FREE';

  const styles: Record<string, string> = {
    FREE: 'bg-slate-800 text-slate-400 border-slate-700',
    STANDARD: 'bg-cyan-900/30 text-cyan-400 border-cyan-800',
    PREMIUM: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${styles[p] || styles.FREE}`}>
      {p === 'PREMIUM' && <Crown className="h-3 w-3" />}
      {PLAN_LABELS[p as PlanType] || p}
    </span>
  );
}

interface FeatureListProps {
  plan: PlanType;
}

export function FeatureList({ plan }: FeatureListProps) {
  const allFeatures: { key: PlanFeatureKey; label: string }[] = [
    { key: 'aiAnalysis', label: 'AI 분석' },
    { key: 'maxAssets', label: '자산 관리' },
    { key: 'advancedReports', label: '고급 보고서' },
    { key: 'pdfDownload', label: 'PDF 다운로드' },
    { key: 'gapAnalysis', label: '갭 분석' },
    { key: 'operationStatement', label: '운영명세서' },
    { key: 'zeroDayScanning', label: '제로데이 스캔' },
    { key: 'apiAccess', label: 'API 접근' },
    { key: 'prioritySupport', label: '우선 지원' },
  ];

  return (
    <div className="space-y-1.5">
      {allFeatures.map(({ key, label }) => {
        const allowed = hasFeature(plan, key);
        return (
          <div key={key} className="flex items-center gap-2 text-xs">
            <div className={`w-1.5 h-1.5 rounded-full ${allowed ? 'bg-green-500' : 'bg-slate-700'}`} />
            <span className={allowed ? 'text-slate-300' : 'text-slate-600'}>{label}</span>
            {key === 'maxAssets' && (
              <span className="text-slate-500">(최대 {plan === 'FREE' ? '3' : '무제한'})</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

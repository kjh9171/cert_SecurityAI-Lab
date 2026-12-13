'use client';

export interface AnomalyTypeBadgeProps {
  type: string;
}

const TYPE_LABELS: Record<string, string> = {
  BRUTE_FORCE: '무차별 대입',
  ADMIN_OVERACTIVE: '과도한 관리활동',
  BULK_UPLOAD: '대량 업로드',
  ASSET_DELETION: '자산 삭제',
  DORMANT_USER: '장기 미사용',
  SUSPICIOUS_LOGIN: '의심스러운 로그인',
  RAPID_SCAN: '급속 스캔',
  UNUSUAL_HOURS: '이상 시간대 활동',
};

const TYPE_COLORS: Record<string, string> = {
  BRUTE_FORCE: 'border-secondary/40 text-secondary',
  ADMIN_OVERACTIVE: 'border-amber-500/40 text-amber-600',
  BULK_UPLOAD: 'border-hover text-secondary',
  ASSET_DELETION: 'border-secondary/40 text-secondary',
  DORMANT_USER: 'border-default text-secondary',
  SUSPICIOUS_LOGIN: 'border-secondary/40 text-secondary',
  RAPID_SCAN: 'border-amber-500/40 text-amber-600',
  UNUSUAL_HOURS: 'border-hover text-secondary',
};

export function AnomalyTypeBadge({ type }: AnomalyTypeBadgeProps) {
  return (
    <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${TYPE_COLORS[type] || 'border-default text-secondary'}`}>
      {TYPE_LABELS[type] || type}
    </span>
  );
}

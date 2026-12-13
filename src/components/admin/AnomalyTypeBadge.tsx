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
  BRUTE_FORCE: 'border-[#dc2626]/40 text-[#dc2626]',
  ADMIN_OVERACTIVE: 'border-amber-500/40 text-amber-600',
  BULK_UPLOAD: 'border-[#d1d5db] text-[#555555]',
  ASSET_DELETION: 'border-[#dc2626]/40 text-[#dc2626]',
  DORMANT_USER: 'border-[#e2e8f0] text-[#737373]',
  SUSPICIOUS_LOGIN: 'border-[#dc2626]/40 text-[#dc2626]',
  RAPID_SCAN: 'border-amber-500/40 text-amber-600',
  UNUSUAL_HOURS: 'border-[#d1d5db] text-[#555555]',
};

export function AnomalyTypeBadge({ type }: AnomalyTypeBadgeProps) {
  return (
    <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${TYPE_COLORS[type] || 'border-[#e2e8f0] text-[#737373]'}`}>
      {TYPE_LABELS[type] || type}
    </span>
  );
}

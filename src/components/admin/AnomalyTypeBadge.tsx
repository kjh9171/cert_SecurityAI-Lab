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
  BRUTE_FORCE: 'bg-red-900/30 text-red-300 border-red-700/40',
  ADMIN_OVERACTIVE: 'bg-orange-900/30 text-orange-300 border-orange-700/40',
  BULK_UPLOAD: 'bg-yellow-900/30 text-yellow-300 border-yellow-700/40',
  ASSET_DELETION: 'bg-rose-900/30 text-rose-300 border-rose-700/40',
  DORMANT_USER: 'bg-slate-700/50 text-slate-300 border-slate-600/40',
  SUSPICIOUS_LOGIN: 'bg-red-900/30 text-red-300 border-red-700/40',
  RAPID_SCAN: 'bg-amber-900/30 text-amber-300 border-amber-700/40',
  UNUSUAL_HOURS: 'bg-purple-900/30 text-purple-300 border-purple-700/40',
};

export function AnomalyTypeBadge({ type }: AnomalyTypeBadgeProps) {
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded font-medium border ${TYPE_COLORS[type] || 'bg-slate-700/50 text-slate-300 border-slate-600/40'}`}>
      {TYPE_LABELS[type] || type}
    </span>
  );
}

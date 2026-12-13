// 보고서 표시용 스타일·날짜 헬퍼 (page.tsx에서 분리)

// ── Importance / status style helpers ──────────────────────
export const impStyle = (imp: string) => {
  switch (imp) {
    case '상': return 'text-red-600 font-bold';
    case '중': return 'text-amber-500 font-bold';
    case '하': return 'text-yellow-600 font-bold';
    default: return 'text-slate-600';
  }
};

export const statusBadge = (status: string) => {
  if (status === '취약') return 'bg-red-100 text-red-800 border-red-200';
  return 'bg-green-100 text-green-800 border-green-200';
};

export const diskColor = (usage: number) => {
  if (usage >= 80) return 'bg-red-500';
  if (usage >= 60) return 'bg-amber-500';
  if (usage >= 30) return 'bg-slate-500';
  return 'bg-emerald-500';
};

export const formatDate = (d: string) => {
  if (!d) return '';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[0]}.${parts[1]}.${parts[2]}`;
  return d;
};


/** PDF 내보내기 본체 (동적 임포트 유지). 성공 시 true. */
export async function exportReportPdf(element: HTMLElement, fileBaseName: string): Promise<boolean> {
  try {
    const { exportElementToPdf } = await import('@/lib/pdf-export');
    const safeName = fileBaseName.replace(/[\\/:*?"<>|]/g, '_');
    await exportElementToPdf(element, `${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
    return true;
  } catch {
    return false;
  }
}

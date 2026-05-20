export const PLANS = {
  free: { name: 'Free', price: 0, currency: 'KRW', maxUsers: 1, maxScans: 0, maxChecklistItems: 20 },
  pro: { name: 'Pro', price: 79000, currency: 'KRW', maxUsers: 3, maxScans: 5, maxChecklistItems: Infinity },
  enterprise: { name: 'Enterprise', price: 390000, currency: 'KRW', maxUsers: Infinity, maxScans: Infinity, maxChecklistItems: Infinity },
}

export const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

export const GAP_STATUS_LABELS: Record<string, string> = {
  YES: '충족',
  PARTIAL: '부분충족',
  NO: '미충족',
  NA: 'N/A',
}

export const SCAN_CATEGORIES = [
  '접근통제', '취약점 관리', '로그 관리', '네트워크 보안',
  '물리적 보안', '침해대응', '개인정보보호', '공급망 보안',
]

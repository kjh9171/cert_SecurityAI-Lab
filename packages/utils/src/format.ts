export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('ko-KR')
}

export function formatCurrency(amount: number, currency = 'KRW'): string {
  return new Intl.NumberFormat('ko-KR', { style: 'currency', currency }).format(amount)
}

export function formatCVSS(score: number): string {
  if (score >= 9.0) return 'Critical'
  if (score >= 7.0) return 'High'
  if (score >= 4.0) return 'Medium'
  return 'Low'
}

export function getSeverityColor(severity: string): string {
  const colors: Record<string, string> = {
    critical: '#DC2626',
    high: '#F97316',
    medium: '#EAB308',
    low: '#22C55E',
  }
  return colors[severity.toLowerCase()] || '#6B7280'
}

export function getScoreColor(score: number): string {
  if (score >= 90) return '#22C55E'
  if (score >= 70) return '#3B82F6'
  if (score >= 40) return '#F97316'
  return '#DC2626'
}

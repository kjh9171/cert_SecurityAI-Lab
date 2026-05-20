export const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = (typeof SEVERITY_ORDER)[number];

export const cvssToSeverity = (cvssScore: number): Severity => {
  if (cvssScore >= 9.0) return 'critical';
  if (cvssScore >= 7.0) return 'high';
  if (cvssScore >= 4.0) return 'medium';
  return 'low';
};

export const getSeverityLabel = (severity: Severity): string => {
  return severity.toUpperCase();
};

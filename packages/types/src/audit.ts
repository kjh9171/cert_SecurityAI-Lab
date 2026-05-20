export interface AuditJob {
  id: string
  asset_id: string
  user_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  started_at?: string
  completed_at?: string
  error_message?: string
  created_at: string
}

export interface AuditResult {
  id: string
  asset_id: string
  job_id?: string
  score?: number
  status: 'running' | 'completed' | 'failed'
  critical_count: number
  high_count: number
  medium_count: number
  low_count: number
  total_vulnerabilities: number
  completed_at?: string
  created_at: string
}

export interface Vulnerability {
  id: string
  audit_id: string
  asset_id: string
  title: string
  description?: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  category?: string
  remediation?: string
  isms_control_id?: string
  status: 'open' | 'in_progress' | 'resolved' | 'mitigated'
  created_at: string
}

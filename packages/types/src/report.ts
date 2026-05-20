export interface Report {
  id: string
  audit_id?: string
  title: string
  format: 'pdf' | 'html' | 'json' | 'xlsx'
  file_path?: string
  file_size: number
  download_count: number
  organization_id?: string
  created_by?: string
  created_at: string
}

export type ReportType = 'executive' | 'technical' | 'gap' | 'action'

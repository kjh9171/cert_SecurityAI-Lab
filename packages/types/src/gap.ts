export interface GapItem {
  id: string
  control_id: string
  domain: string
  group_name?: string
  title: string
  detail?: string
  gap_status: 'YES' | 'PARTIAL' | 'NO' | 'NA'
  gap_finding?: string
  gap_action?: string
  overall_score?: number
  organization_id?: string
  created_at: string
  updated_at: string
}

export interface GapHistory {
  id: string
  gap_item_id: string
  year: number
  gap_status: 'YES' | 'PARTIAL' | 'NO' | 'NA'
  gap_finding?: string
  gap_action?: string
  overall_score?: number
  created_at: string
}

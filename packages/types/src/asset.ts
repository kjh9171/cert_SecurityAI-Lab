export interface Asset {
  id: string
  name: string
  type: 'linux' | 'windows' | 'network' | 'unknown'
  ip_address?: string
  hostname?: string
  os?: string
  port: number
  status: 'pending' | 'scanning' | 'done' | 'failed'
  score?: number
  last_scan_at?: string
  organization_id?: string
  created_at: string
}

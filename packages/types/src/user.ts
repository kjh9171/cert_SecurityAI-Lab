export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'organization_admin' | 'security_manager' | 'compliance_officer' | 'viewer'
  organization_id?: string
  is_active: boolean
  last_login_at?: string
  created_at: string
}

export interface Organization {
  id: string
  name: string
  industry?: string
  size: number
  contact_email?: string
  contact_phone?: string
  address?: string
  created_at: string
}

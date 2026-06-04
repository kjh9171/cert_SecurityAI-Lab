export type Role = 'USER' | 'MANAGER' | 'ADMIN';
export type Plan = 'FREE' | 'PRO' | 'ENTERPRISE';

export enum RoleLevel {
  USER = 0,
  MANAGER = 1,
  ADMIN = 2,
}

export type Permission = 'read' | 'write' | 'delete' | 'admin' | 'manage_users' | 'manage_scans' | 'manage_inquiries' | 'manage_notices' | 'view_logs' | 'view_anomalies' | 'view_health';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  USER: ['read'],
  MANAGER: ['read', 'write', 'view_logs', 'view_anomalies', 'view_health', 'manage_inquiries'],
  ADMIN: ['read', 'write', 'delete', 'admin', 'manage_users', 'manage_scans', 'manage_inquiries', 'manage_notices', 'view_logs', 'view_anomalies', 'view_health'],
};

export interface RBACUser {
  id: string;
  role: Role;
  plan: Plan;
  name?: string | null;
  email?: string | null;
  company?: string | null;
  canInitiateIsmsReview?: boolean;
  isSecurityOfficer?: boolean;
}

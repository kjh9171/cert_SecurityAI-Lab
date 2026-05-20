export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'analyst' | 'viewer';
  organizationId: string;
  createdAt: Date;
}

export interface Organization {
  id: string;
  name: string;
  industry: string;
  employeeCount: number;
  plan: 'free' | 'pro' | 'enterprise';
  settings: OrganizationSettings;
  createdAt: Date;
}

export interface OrganizationSettings {
  isTwoFactorEnabled: boolean;
  ipWhitelist: string[];
  notificationChannels: NotificationChannel[];
  whiteLabel?: WhiteLabelConfig;
}

export interface NotificationChannel {
  type: 'email' | 'slack';
  config: any;
}

export interface WhiteLabelConfig {
  logoUrl?: string;
  brandColor: string;
  companyName: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  createdAt: Date;
}

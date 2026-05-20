export type ReportType = 'executive_summary' | 'technical_detail' | 'gap_analysis' | 'remediation_plan';

export interface Report {
  id: string;
  organizationId: string;
  auditId: string;
  type: ReportType;
  status: 'draft' | 'preview' | 'published' | 'archived';
  title?: string;
  content: any; // PDF/Word content
  format: 'pdf' | 'docx' | 'xlsx';
  watermarked: boolean;
  whiteLabel?: WhiteLabelConfig;
  shareUrl?: string;
  expiresAt?: Date;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReportPreview {
  pageCount: number;
  thumbnailUrls: string[];
  metadata: {
    title: string;
    author: string;
    subject: string;
    keywords: string[];
  };
}

export interface WhiteLabelConfig {
  logoUrl?: string;
  brandColor: string;
  companyName: string;
  footerText?: string;
}

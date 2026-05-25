/**
 * Diagnostic Scan Result Types
 * 
 * These types define the structure of diagnostic scan results and their associated reports.
 */

/**
 * Represents a single vulnerability finding from a diagnostic scan.
 */
export interface VulnerabilityFinding {
    id: string;
    title: string;
    severity: 'Critical' | 'High' | 'Medium' | 'Low';
    description: string;
    affectedSystem: string;
    recommendation: string;
    category: string;
    cveId?: string;
    port?: number;
    protocol?: string;
}

/**
 * Represents the complete result of a diagnostic scan.
 */
export interface DiagnosticScanResult {
    scanId: string;
    target: string; // IP address or domain
    scanDate: Date;
    findings: VulnerabilityFinding[];
    totalFindings: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    scanStatus: 'completed' | 'failed' | 'running';
    scanDuration?: number; // in seconds
}

/**
 * Represents an ISMS-P control item with detailed information.
 */
export interface ISMSPControl {
    id: string;
    controlId: string;
    title: string;
    description: string;
    category: string;
    requirement: string;
    guideline: string;
    implementationCriteria: string[];
}

/**
 * Represents the mapping between a finding and its associated ISMS-P controls.
 */
export interface FindingToControlMapping {
    findingId: string;
    controlId: string;
}

/**
 * Represents a compliance mapping entry in the final report.
 */
export interface ComplianceMapping {
    findingId: string;
    findingTitle: string;
    findingSeverity: 'Critical' | 'High' | 'Medium' | 'Low';
    associatedControls: ISMSPControl[];
    complianceStatus: 'Compliant' | 'Non-Compliant' | 'Partial' | 'Not Applicable';
    gapAnalysis?: string;
    securityGuidelines: string[];
}

/**
 * Represents the complete diagnostic report with ISMS-P integration.
 */
export interface DiagnosticReport {
    scanId: string;
    target: string;
    scanDate: Date;
    totalFindings: number;
    findingSummary: {
        critical: number;
        high: number;
        medium: number;
        low: number;
    };
    complianceMapping: ComplianceMapping[];
    overallComplianceStatus: 'Compliant' | 'Non-Compliant' | 'Partial';
    recommendations: string[];
    securityGuidelines: string[];
    generatedAt: Date;
}
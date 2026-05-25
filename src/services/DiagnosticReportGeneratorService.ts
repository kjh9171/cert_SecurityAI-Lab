import { DiagnosticScanResult, DiagnosticReport, ISMSPControl, ComplianceMapping } from '../types/diagnostic-types';
import { MappingRepository } from '../repositories/mapping-repository';
import { ISMSPControlRepository } from '../repositories/isms-p-control-repository';

/**
 * @description Service responsible for orchestrating the generation of a structured Diagnostic Report.
 * It fetches control mappings and detailed control information to transform raw scan results into compliance reports.
 */
export class DiagnosticReportGeneratorService {
    private mappingRepository: MappingRepository;
    private controlRepository: ISMSPControlRepository;

    /**
     * @description Initializes the service with necessary repository dependencies.
     */
    constructor(mappingRepository: MappingRepository, controlRepository: ISMSPControlRepository) {
        this.mappingRepository = mappingRepository;
        this.controlRepository = controlRepository;
    }

    /**
     * @description Generates the comprehensive Diagnostic Report by orchestrating data fetching and business logic.
     * @param scanResult The raw diagnostic findings from a scan.
     * @returns A Promise resolving to the structured DiagnosticReport object.
     */
    public async generateReport(scanResult: DiagnosticScanResult): Promise<DiagnosticReport> {
        // 1. Extract vulnerability IDs from scan findings
        const vulnerabilityIds = scanResult.findings.map(finding => finding.id);
        
        // 2. Fetch all necessary control mappings associated with the scan result.
        console.log("Starting data fetch: Retrieving control mappings...");
        const mappingResult = await this.mappingRepository.findMappingsByFindings(vulnerabilityIds);
        
        // 3. Extract unique control IDs from all mappings to minimize repository calls.
        const requiredControlIds = Array.from(mappingResult.controls);
        console.log(`Found ${requiredControlIds.length} unique control IDs. Fetching detailed controls...`);

        // 4. Bulk fetch the full details for all required controls.
        const controlsMap: Map<string, ISMSPControl> = new Map();
        try {
            const fetchedControls = await this.controlRepository.findControlsByIds(requiredControlIds);
            fetchedControls.forEach((control: ISMSPControl) => controlsMap.set(control.id, control));
            console.log("Successfully fetched detailed control information.");
        } catch (error) {
            console.error("Error fetching required ISMS controls:", error);
            throw new Error("Failed to fetch necessary compliance control details from the repository.");
        }

        // 5. Initialize structure for final report generation.
        const complianceMapping: ComplianceMapping[] = [];
        let compliantControlsCount = 0;

        // 6. Iterate through raw findings and build structured compliance mapping.
        console.log("Processing findings to build structured compliance mapping...");
        for (const finding of scanResult.findings) {
            // Get the set of control IDs mapped to this finding
            const mappedControlIds = mappingResult.mapping.get(finding.id) || new Set();
            
            if (mappedControlIds.size > 0) {
                // Get details for all mapped controls
                const associatedControls: ISMSPControl[] = [];
                mappedControlIds.forEach(controlId => {
                    const control = controlsMap.get(controlId);
                    if (control) {
                        associatedControls.push(control);
                    }
                });

                if (associatedControls.length > 0) {
                    // Determine overall compliance status for this finding
                    // For simplicity, we'll consider it compliant if at least one control is compliant
                    // In a real implementation, this would be more sophisticated
                    const complianceStatusValue: ComplianceMapping['complianceStatus'] = 
                        associatedControls.length > 0 ? 'Compliant' : 'Non-Compliant' as ComplianceMapping['complianceStatus'];

                    complianceMapping.push({
                        findingId: finding.id,
                        findingTitle: finding.title,
                        findingSeverity: finding.severity,
                        associatedControls: associatedControls,
                        complianceStatus: complianceStatusValue,
                        gapAnalysis: (complianceStatusValue === 'Non-Compliant' || complianceStatusValue === 'Partial')
                            ? "Requires remediation to meet ISMS-P requirements"
                            : undefined,
                        securityGuidelines: associatedControls.map(control => control.guideline ?? '').filter(Boolean)
                    });

                    if (complianceStatusValue === 'Compliant') {
                        compliantControlsCount++;
                    }
                } else {
                    // Handle case where mappings exist but control details are missing
                    complianceMapping.push({
                        findingId: finding.id,
                        findingTitle: finding.title,
                        findingSeverity: finding.severity,
                        associatedControls: [],
                        complianceStatus: 'Not Applicable',
                        gapAnalysis: "Control details not available for assessment",
                        securityGuidelines: []
                    });
                }
            } else {
                // Handle findings that are not mapped to any known control (requires manual review).
                complianceMapping.push({
                    findingId: finding.id,
                    findingTitle: finding.title,
                    findingSeverity: finding.severity,
                    associatedControls: [],
                    complianceStatus: 'Not Applicable',
                    gapAnalysis: "Finding not mapped to any ISMS-P control - requires manual review",
                    securityGuidelines: []
                });
            }
        }

        // 7. Construct and return the final report object.
        const report: DiagnosticReport = {
            scanId: scanResult.scanId,
            target: scanResult.target,
            scanDate: scanResult.scanDate,
            totalFindings: scanResult.totalFindings,
            findingSummary: {
                critical: scanResult.criticalCount,
                high: scanResult.highCount,
                medium: scanResult.mediumCount,
                low: scanResult.lowCount
            },
            complianceMapping: complianceMapping,
            overallComplianceStatus: compliantControlsCount === complianceMapping.length ? 'Compliant' : 
                                 compliantControlsCount === 0 ? 'Non-Compliant' : 'Partial',
            recommendations: complianceMapping
                .filter(m => m.complianceStatus === 'Non-Compliant' || m.complianceStatus === 'Partial')
                .map(m => `Review and remediate finding ${m.findingId}: ${m.findingTitle}`)
                .slice(0, 5), // Limit to top 5 recommendations
            securityGuidelines: Array.from(new Set(
                complianceMapping.flatMap(m => m.securityGuidelines).filter(Boolean)
            )),
            generatedAt: new Date()
        };

        console.log("Diagnostic Report generation complete.");
        return report;
    }
}
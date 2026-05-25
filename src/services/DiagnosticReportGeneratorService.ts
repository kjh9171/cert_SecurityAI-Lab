import { DiagnosticScanResult, DiagnosticReport } from '../types/diagnostic-types';
import { MappingRepository } from '../repositories/mapping-repository';
import { ISMS_P_ControlRepository } from '../repositories/isms-p-control-repository';

/**
 * @description Service responsible for orchestrating the generation of a structured Diagnostic Report.
 * It fetches control mappings and detailed control information to transform raw scan results into compliance reports.
 */
export class DiagnosticReportGeneratorService {
    private mappingRepository: MappingRepository;
    private controlRepository: ISMS_P_ControlRepository;

    /**
     * @description Initializes the service with necessary repository dependencies.
     */
    constructor(mappingRepository: MappingRepository, controlRepository: ISMS_P_ControlRepository) {
        this.mappingRepository = mappingRepository;
        this.controlRepository = controlRepository;
    }

    /**
     * @description Generates the comprehensive Diagnostic Report by orchestrating data fetching and business logic.
     * @param scanResult The raw diagnostic findings from a scan.
     * @returns A Promise resolving to the structured DiagnosticReport object.
     */
    public async generateReport(scanResult: DiagnosticScanResult): Promise<DiagnosticReport> {
/**
 * @description Generates the comprehensive Diagnostic Report by orchestrating data fetching and business logic.
 * @param scanResult The raw diagnostic findings from a scan.
 * @returns A Promise resolving to the structured DiagnosticReport object.
 */
public async generateReport(scanResult: DiagnosticScanResult): Promise<DiagnosticReport> {
    // 1. Fetch all necessary control mappings associated with the scan result.
    console.log("Starting data fetch: Retrieving control mappings...");
    const mapping = await this.mappingRepository.getMappings(scanResult);

    if (!mapping || mapping.length === 0) {
        console.warn("No control mappings found for the given diagnostic scan result.");
        // If no mappings are found, we can still generate a report with empty compliance details.
        return {
            reportId: "N/A", // Placeholder or generated ID
            title: `Diagnostic Report - ${scanResult.timestamp}`,
            complianceMapping: [],
            summaryMetrics: { totalFindings: scanResult.findings.length, compliantControls: 0 }
        };
    }

    // Extract unique control IDs from all mappings to minimize repository calls.
    const requiredControlIds = Array.from(new Set(mapping.map(m => m.controlId)));
    console.log(`Found ${requiredControlIds.length} unique control IDs. Fetching detailed controls...`);

    // 2. Bulk fetch the full details for all required controls.
    const controlsMap: Map<string, any> = new Map();
    try {
        const fetchedControls = await this.controlRepository.fetchControlsByIds(requiredControlIds);
        fetchedControls.forEach((control: any) => controlsMap.set(control.id, control));
        console.log("Successfully fetched detailed control information.");
    } catch (error) {
        console.error("Error fetching required ISMS controls:", error);
        throw new Error("Failed to fetch necessary compliance control details from the repository.");
    }

    // 3. Initialize structure for final report generation.
    const complianceMapping: any[] = [];
    let compliantControlsCount = 0;

    // 4. Iterate through raw findings and build structured compliance mapping.
    console.log("Processing findings to build structured compliance mapping...");
    for (const finding of scanResult.findings) {
        // Find all mappings for the current finding across different controls/areas.
        const relevantMappings = mapping.filter(m => m.findingId === finding.id);

        if (relevantMappings.length > 0) {
            // For simplicity, we use the first mapping found to represent the core compliance link.
            // In a real-world scenario, this logic might need to aggregate multiple mappings per finding.
            const primaryMapping = relevantMappings[0];
            const controlId = primaryMapping.controlId;
            const controlDetails = controlsMap.get(controlId);

            if (controlDetails) {
                // Construct the structured compliance mapping object.
                complianceMapping.push({
                    findingId: finding.id,
                    findingDescription: finding.description,
                    severity: finding.severity,
                    mappedControlId: controlId,
                    controlName: controlDetails.name, // Assuming controlDetails has a 'name' field
                    isCompliant: findStatus(finding) === 'PASS', // Determine compliance status from the raw finding
                    evidenceLink: `${process.env.BASE_URL}/scan/${finding.id}` // Placeholder link generation
                });

                if (findStatus(finding) === 'PASS') {
                    compliantControlsCount++;
                }
            } else {
                // Critical error handling: Mapping exists, but control details are missing.
                console.warn(`Warning: Control ID ${controlId} found for finding ${finding.id}, but no detailed control information was retrieved. Skipping compliance mapping.`);
                complianceMapping.push({
                    findingId: finding.id,
                    findingDescription: finding.description,
                    severity: finding.severity,
                    mappedControlId: controlId,
                    controlName: `[MISSING CONTROL DETAILS]`,
                    isCompliant: findStatus(finding) === 'PASS',
                    evidenceLink: `${process.env.BASE_URL}/scan/${finding.id}`
                });
            }
        } else {
             // Handle findings that are not mapped to any known control (requires manual review).
            complianceMapping.push({
                findingId: finding.id,
                findingDescription: finding.description,
                severity: finding.severity,
                mappedControlId: 'N/A',
                controlName: 'Unmapped Finding - Manual Review Required',
                isCompliant: false, // Assume non-compliance if unmapped
                evidenceLink: `${process.env.BASE_URL}/scan/${finding.id}`
            });
        }
    }

    // 5. Construct and return the final report object.
    const report: DiagnosticReport = {
        reportId: `DIAG-${Date.now()}`, // Generate a unique ID for the report
        title: `Diagnostic Compliance Report - ${scanResult.timestamp}`,
        complianceMapping: complianceMapping,
        summaryMetrics: {
            totalFindings: scanResult.findings.length,
            compliantControls: compliantControlsCount,
            unmappedFindings: complianceMapping.filter(m => m.mappedControlId === 'N/A').length,
        }
    };

    console.log("Diagnostic Report generation complete.");
    return report;
}
    }
}
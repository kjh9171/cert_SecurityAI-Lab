import { ComparisonReport, Discrepancy, Severity } from '../types/comparison';

/**
 * Service responsible for performing deep comparison between two object states
 * (Source A vs Source B) and generating a structured report of differences.
 */
export class ComparisonAnalysisService {

    /**
     * Compares sourceA (current state) against sourceB (desired state).
     * @param sourceA The current state object.
     * @param sourceB The desired or target state object.
     * @returns A Promise resolving to a structured ComparisonReport.
     */
    public async compareInputs(sourceA: object, sourceB: object): Promise<ComparisonReport> {
        if (!sourceA || typeof sourceA !== 'object' || Array.isArray(sourceA)) {
            throw new Error("Invalid input for sourceA. Must be a non-array object.");
        }
        if (!sourceB || typeof sourceB !== 'object' || Array.isArray(sourceB)) {
            throw new Error("Invalid input for sourceB. Must be a non-array object.");
        }

        const discrepancies: Discrepancy[] = [];

        // Start the recursive comparison process from the root level
        this._deepCompare(sourceA, sourceB, "", discrepancies);

        return {
            isCompatible: discrepancies.length === 0 || this._areOnlyMinorDiscrepancies(discrepancies),
            totalDiscrepancies: discrepancies.length,
            discrepancies: discrepancies,
        };
    }

    /**
     * Helper to determine if all found discrepancies are only Minor or Info severity.
     */
    private _areOnlyMinorDiscrepancies(discrepancies: Discrepancy[]): boolean {
        return discrepancies.every(d => d.severity === Severity.Info || d.severity === Severity.Minor);
    }

    // Placeholder for the core recursive logic (to be implemented in subsequent steps)
    private _deepCompare(a: any, b: any, path: string, reportDiscrepancies: Discrepancy[]): void {
        // This method will contain the complex diffing algorithm.
        console.log(`[TODO] Implement deep comparison logic for path: ${path}`);
    }
}
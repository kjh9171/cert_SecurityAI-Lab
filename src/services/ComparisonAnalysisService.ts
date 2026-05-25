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

    /**
     * Recursive method to compare two values and report discrepancies.
     */
    private _deepCompare(a: any, b: any, path: string, reportDiscrepancies: Discrepancy[]): void {
        const typeA = typeof a;
        const typeB = typeof b;

        // 1. Handle Type Mismatch (Critical Severity)
        if (typeA !== typeB || (typeA === 'object' && null !== a && null !== b && Array.isArray(a) !== Array.isArray(b))) {
            reportDiscrepancies.push({
                path: path,
                sourceAValue: a,
                sourceBValue: b,
                severity: Severity.Critical,
                description: `Type mismatch detected at ${path}. Source A is type '${typeA}' and Source B is type '${typeB}'.`,
                recommendation: 'Ensure data types are consistent across all inputs.'
            });
            return;
        }

        const aIsArray = Array.isArray(a);
        const bIsArray = Array.isArray(b);

        // 2. Handle Primitives (including null)
        if (!aIsArray && !bIsArray) {
            if (a === null || typeof a !== 'object') {
                if (a !== b) {
                    let severity: Severity;
                    let description: string;
                    let recommendation: string;

                    if ((typeof a === 'string' && typeof b === 'number') || (typeof a === 'number' && typeof b === 'string')) {
                        severity = Severity.Major;
                        description = `Type mismatch detected at ${path}. Source A is type '${typeA}' and Source B is type '${typeB}'.`;
                        recommendation = 'Ensure consistent data types for fields.';
                    } else {
                        severity = Severity.Minor;
                        description = `Value discrepancy found at ${path}. Value changed from '${a}' to '${b}'.`;
                        recommendation = 'Review the change and confirm if the update is intended.';
                    }

                    reportDiscrepancies.push({
                        path: path,
                        sourceAValue: a,
                        sourceBValue: b,
                        severity: severity,
                        description: description,
                        recommendation: recommendation
                    });
                }
                return;
            }
        }

        // 3. Handle Arrays
        if (aIsArray && bIsArray) {
            const maxLength = Math.max(a.length, b.length);
            for (let i = 0; i < maxLength; i++) {
                const newPath = `${path}[${i}]`;

                if (!(i in a) && (b !== undefined)) {
                    reportDiscrepancies.push({
                        path: newPath,
                        sourceAValue: undefined,
                        sourceBValue: b[i],
                        severity: Severity.Info,
                        description: `Array addition detected at index ${i}. Value '${b[i]}' was added in Source B.`,
                        recommendation: 'Confirm if this element should be preserved.'
                    });
                } else if ((i in a) && !(i in b)) {
                    reportDiscrepancies.push({
                        path: newPath,
                        sourceAValue: a[i],
                        sourceBValue: undefined,
                        severity: Severity.Info,
                        description: `Array deletion detected at index ${i}. Value '${a[i]}' was removed in Source B.`,
                        recommendation: 'Confirm if this removal is intentional.'
                    });
                } else {
                    this._deepCompare(a[i], b[i], newPath, reportDiscrepancies);
                }
            }
            return;
        }

        // 4. Handle Objects (non-array)
        if (!aIsArray && !bIsArray && typeof a === 'object' && typeof b === 'object') {
            const keysA = Object.keys(a);
            const keysB = Object.keys(b);
            // Convert Set to array for iteration
            const allKeysArray: string[] = Array.from(new Set([...keysA, ...keysB]));
            for (const key of allKeysArray) {
                const newPath = path ? `${path}.${key}` : key;
                const valA = a[key];
                const valB = b[key];
                const existsInA = Object.prototype.hasOwnProperty.call(a, key);
                const existsInB = Object.prototype.hasOwnProperty.call(b, key);

                if (!existsInA && existsInB) {
                    reportDiscrepancies.push({
                        path: newPath,
                        sourceAValue: undefined,
                        sourceBValue: valB,
                        severity: Severity.Info,
                        description: `Key '${key}' was added in Source B.`,
                        recommendation: 'Confirm if this field should be retained.'
                    });
                } else if (existsInA && !existsInB) {
                    reportDiscrepancies.push({
                        path: newPath,
                        sourceAValue: valA,
                        sourceBValue: undefined,
                        severity: Severity.Info,
                        description: `Key '${key}' was deleted in Source B.`,
                        recommendation: 'Confirm if this field should be removed.'
                    });
                } else {
                    this._deepCompare(valA, valB, newPath, reportDiscrepancies);
                }
            }
        }
    }
}
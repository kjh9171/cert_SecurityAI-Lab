/**
 * Defines the severity level of a detected discrepancy.
 */
export enum Severity {
    Critical = "CRITICAL", // Must be fixed immediately (e.g., missing required field)
    Major = "MAJOR",       // Significant deviation, needs attention (e.g., type mismatch in array)
    Minor = "MINOR",       // Cosmetic or non-breaking difference (e.g., whitespace change, order change)
    Info = "INFO"          // Informational observation (e.g., field present but value is null/undefined)
}

/**
 * Details a single observed discrepancy between the source and target state.
 */
export interface Discrepancy {
    path: string;            // Dot-notation path to the differing field (e.g., 'user.address.zip')
    sourceAValue: any;       // Value from Source A (Current)
    sourceBValue: any;       // Value from Source B (Target/Desired)
    severity: Severity;      // Calculated severity of this difference
    description: string;     // Human-readable explanation of the difference
    recommendedAction: string;// Action to resolve the discrepancy
}

/**
 * The structured report containing all comparison findings.
 */
export interface ComparisonReport {
    isCompatible: boolean;   // True if no discrepancies are found or only minor ones exist
    totalDiscrepancies: number;
    discrepancies: Discrepancy[]; // Array of all detected differences
}
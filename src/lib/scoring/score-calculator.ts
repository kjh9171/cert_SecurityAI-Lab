import { ParsedFinding } from './types'; // Assuming ParsedFinding type is available or defined nearby

/**
 * Calculates a composite security score (0-100) based on an array of parsed findings.
 *
 * Scoring Logic:
 * 1. Base Score starts at 100.
 * 2. Penalties are applied based on the count of findings for each severity:
 *    - High Severity: -30 points per finding.
 *    - Medium Severity: -20 points per finding.
 *    - Low Severity: -10 points per finding.
 *
 * @param findings An array of ParsedFinding objects.
 * @returns An object containing the totalScore and a breakdown of penalties applied.
 */
export function calculateScore(findings: ParsedFinding[]): { totalScore: number, breakdown: Record<string, number> } {
  let totalPenalty = 0;
  const breakdown: Record<string, number> = {
    High: 0,
    Medium: 0,
    Low: 0,
  };

  // 1. Count findings by severity
  findings.forEach(finding => {
    if (finding.severity === 'High') {
      totalPenalty += 30;
      breakdown.High++;
    } else if (finding.severity === 'Medium') {
      totalPenalty += 20;
      breakdown.Medium++;
    } else if (finding.severity === 'Low') {
      totalPenalty += 10;
      breakdown.Low++;
    }
  });

  // 2. Calculate final score
  let totalScore = 100 - totalPenalty;

  // 3. Clamp the score between 0 and 100
  totalScore = Math.max(0, Math.min(100, totalScore));

  breakdown.penaltyApplied = totalPenalty; // Include total penalty in breakdown for clarity

  return {
    totalScore: parseFloat(totalScore.toFixed(2)),
    breakdown: breakdown,
  };
}
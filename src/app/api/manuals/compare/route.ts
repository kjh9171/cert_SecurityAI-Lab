import { NextRequest, NextResponse } from 'next/server';
import { ComparisonAnalysisService } from '@/services/ComparisonAnalysisService';
// Assuming these types are defined in src/types/comparison.ts or similar
interface SourcePayload {
    [key: string]: any; // Represents the structure of sourceA and sourceB
}

export interface ComparisonReport {
    isCompatible: boolean;
    totalDiscrepancies: number;
    discrepancies: Array<{
        path: string;
        severity: 'Info' | 'Minor' | 'Major' | 'Critical'; // Matching the enum used in service
        description: string;
        recommendation: string;
        // Add other fields as needed by the report structure
    }>;
}

export async function POST(request: NextRequest) {
    let body: { sourceA: SourcePayload, sourceB: SourcePayload };
    
    // 1. Validate incoming request body for valid JSON and structure
    try {
        body = await request.json();
    } catch (e) {
        console.error("Invalid JSON received:", e);
        return NextResponse.json(
            { error: "Invalid JSON payload provided." }, 
            { status: 400 }
        );
    }

    if (!body || typeof body !== 'object' || !('sourceA' in body) || !('sourceB' in body)) {
        return NextResponse.json(
            { error: "Missing required fields. Request body must contain both 'sourceA' and 'sourceB'." }, 
            { status: 400 }
        );
    }

    const { sourceA, sourceB } = body;

    // Basic check for object types (more rigorous checks might be needed based on specific payload structure)
    if (typeof sourceA !== 'object' || sourceA === null || Array.isArray(sourceA)) {
        return NextResponse.json(
            { error: "Invalid value for sourceA. Must be a non-array object." }, 
            { status: 400 }
        );
    }

    if (typeof sourceB !== 'object' || sourceB === null || Array.isArray(sourceB)) {
        return NextResponse.json(
            { error: "Invalid value for sourceB. Must be a non-array object." }, 
            { status: 400 }
        );
    }

    try {
        // 2. Instantiate and use the ComparisonAnalysisService
        const comparisonService = new ComparisonAnalysisService();
        const report: ComparisonReport = await comparisonService.compareInputs(sourceA, sourceB);

        // 3. Return the comparison report in a properly formatted JSON response
        return NextResponse.json(report, { status: 200 });

    } catch (error) {
        console.error("Comparison Analysis Error:", error);
        // 5. Handle potential service errors and return appropriate HTTP status codes
        let errorMessage = "An unknown error occurred during comparison.";
        if (error instanceof Error) {
            errorMessage = error.message;
        }

        return NextResponse.json(
            { error: `Comparison failed due to a service error: ${errorMessage}` }, 
            { status: 500 }
        );
    }
}
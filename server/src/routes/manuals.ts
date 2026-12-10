import { Hono } from 'hono';
import { requireSession } from '../middleware/auth.js';
import { ComparisonAnalysisService } from '../services/comparison.js';
import { ComparisonReport } from '../types/comparison.js';

interface SourcePayload {
    [key: string]: unknown; // Represents the structure of sourceA and sourceB
}

const manuals = new Hono();

manuals.use('*', requireSession);

// POST /api/manuals/compare
manuals.post('/compare', async (c) => {
    let body: { sourceA: SourcePayload, sourceB: SourcePayload };

    // 1. Validate incoming request body for valid JSON and structure
    try {
        body = await c.req.json();
    } catch (e) {
        console.error("Invalid JSON received:", e);
        return c.json(
            { error: "Invalid JSON payload provided." },
            400
        );
    }

    if (!body || typeof body !== 'object' || !('sourceA' in body) || !('sourceB' in body)) {
        return c.json(
            { error: "Missing required fields. Request body must contain both 'sourceA' and 'sourceB'." },
            400
        );
    }

    const { sourceA, sourceB } = body;

    // Basic check for object types (more rigorous checks might be needed based on specific payload structure)
    if (typeof sourceA !== 'object' || sourceA === null || Array.isArray(sourceA)) {
        return c.json(
            { error: "Invalid value for sourceA. Must be a non-array object." },
            400
        );
    }

    if (typeof sourceB !== 'object' || sourceB === null || Array.isArray(sourceB)) {
        return c.json(
            { error: "Invalid value for sourceB. Must be a non-array object." },
            400
        );
    }

    try {
        // 2. Instantiate and use the ComparisonAnalysisService
        const comparisonService = new ComparisonAnalysisService();
        const report: ComparisonReport = await comparisonService.compareInputs(sourceA, sourceB);

        // 3. Return the comparison report in a properly formatted JSON response
        return c.json(report, 200);

    } catch (error) {
        console.error("Comparison Analysis Error:", error);
        // 5. Handle potential service errors and return appropriate HTTP status codes
        let errorMessage = "An unknown error occurred during comparison.";
        if (error instanceof Error) {
            errorMessage = error.message;
        }

        return c.json(
            { error: `Comparison failed due to a service error: ${errorMessage}` },
            500
        );
    }
});

export default manuals;

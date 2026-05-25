/**
 * MappingRepository.ts
 * 
 * NOTE TO SELF: This file assumes the existence of PrismaClient and models for 
 * Vulnerability (Vulnerability ID), FindingToControlMapping, and Control IDs.
 * The actual location/name of the Prisma client instance must be adjusted.
 */

import { PrismaClient } from '@prisma/client';
import { Map, Set } from 'immutable'; // Assuming immutable or standard JS Map/Set usage

// Placeholder for the actual Prisma Client initialization
const prisma = new PrismaClient(); 

/**
 * Defines the structured output of the mapping function.
 */
export interface MappingResult {
    /** Maps Vulnerability ID to a Set of Control IDs associated with it. */
    mapping: Map<string, Set<string>>;
    /** A set of all unique Control IDs found across all findings. */
    controls: Set<string>;
}

/**
 * Efficiently retrieves all ISMS-P Control IDs associated with a list of Vulnerability IDs 
 * using a single optimized database query (bulk lookup).
 * 
 * @param vulnerabilityIds An array of unique Vulnerability IDs.
 * @returns A structured object containing the mapping and all found control IDs.
 */
export async function findMappingsByFindings(vulnerabilityIds: string[]): Promise<MappingResult> {
    if (!vulnerabilityIds || vulnerabilityIds.length === 0) {
        console.warn("Input array of vulnerabilityIds is empty. Returning empty mappings.");
        return {
            mapping: new Map(),
            controls: new Set()
        };
    }

    // --- OPTIMIZED QUERY STRATEGY (Prisma Raw Query or findMany with WHERE) ---
    // Using a raw query (or structured Prisma filtering) is best for bulk joins.
    // We select only the necessary IDs to minimize data transfer and database load.
    const records = await prisma.$queryRaw`
        SELECT 
            ftc.findingId AS vulnerabilityId, 
            ftc.controlId AS controlId
        FROM 
            "FindingToControlMapping" ftc
        WHERE 
            ftc."findingId" IN ${vulnerabilityIds}
    `;

    // --- POST-PROCESSING AND STRUCTURE BUILDING ---
    const mapping: Map<string, Set<string>> = new Map();
    const controls: Set<string> = new Set();

    for (const record of records) {
        const vulnerabilityId = record.vulnerabilityId;
        const controlId = record.controlId;

        // 1. Build the mapping: Vulnerability ID -> Set<Control IDs>
        if (!mapping.has(vulnerabilityId)) {
            mapping.set(vulnerabilityId, new Set());
        }
        mapping.get(vulnerabilityId)!.add(controlId);

        // 2. Collect all unique Control IDs
        controls.add(controlId);
    }

    return {
        mapping: mapping,
        controls: controls
    };
}

/*
 * Note on Performance and Optimization:
 * The use of $queryRaw with an IN clause is the most efficient way to perform 
 * this bulk lookup in Prisma, preventing N+1 queries.
 * The post-processing loop runs in memory (O(N) where N is the number of records), 
 * which is highly optimized compared to multiple database calls.
 */

// Example usage (for testing purposes):
/*
async function testMappings() {
    const vIds = ["vuln-a", "vuln-b"]; // Replace with actual IDs
    try {
        const result = await findMappingsByFindings(vIds);
        console.log("--- Mapping Results ---");
        result.mapping.forEach((controls, vulnId) => {
            console.log(`Vulnerability ${vulnId} maps to: ${[...controls].join(', ')}`);
        });
        console.log("\n--- Unique Controls Found ---");
        console.log(Array.from(result.controls));
    } catch (error) {
        console.error("Error running test:", error);
    } finally {
        await prisma.$disconnect();
    }
}

// testMappings();
*/
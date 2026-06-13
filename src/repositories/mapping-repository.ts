import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Mapping Repository for Vulnerability to ISMS-P Control relationships
 */
export class MappingRepository {
    /**
     * Efficiently retrieves all ISMS-P Control IDs associated with a list of Vulnerability IDs 
     * using a single optimized database query (bulk lookup).
     * 
     * @param vulnerabilityIds An array of unique Vulnerability IDs.
     * @returns A structured object containing the mapping and all found control IDs.
     */
    async findMappingsByFindings(vulnerabilityIds: string[]): Promise<{
        mapping: Map<string, Set<string>>;
        controls: Set<string>;
    }> {
        if (!vulnerabilityIds || vulnerabilityIds.length === 0) {
            console.warn("Input array of vulnerabilityIds is empty. Returning empty mappings.");
            return {
                mapping: new Map(),
                controls: new Set()
            };
        }

        // Using a raw query for bulk joins to prevent N+1 queries
        const records = await prisma.$queryRaw`
            SELECT 
                ftc.findingId AS vulnerabilityId, 
                ftc.controlId AS controlId
            FROM 
                "FindingToControlMapping" ftc
            WHERE 
                ftc."findingId" IN ${vulnerabilityIds}
        ` as { vulnerabilityId: string; controlId: string }[];

        // Post-processing and structure building
        const mapping: Map<string, Set<string>> = new Map();
        const controls: Set<string> = new Set();

        for (const record of records) {
            const vulnerabilityId = record.vulnerabilityId;
            const controlId = record.controlId;

            // Build the mapping: Vulnerability ID -> Set<Control IDs>
            if (!mapping.has(vulnerabilityId)) {
                mapping.set(vulnerabilityId, new Set());
            }
            mapping.get(vulnerabilityId)!.add(controlId);

            // Collect all unique Control IDs
            controls.add(controlId);
        }

        return {
            mapping: mapping,
            controls: controls
        };
    }
}
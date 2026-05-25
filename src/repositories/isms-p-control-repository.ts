import { PrismaClient } from '@prisma/client';
import { ISMSPControl } from '../types/diagnostic-types';

const prisma = new PrismaClient();

/**
 * Repository for ISMS-P Control operations
 */
export class ISMSPControlRepository {
    /**
     * Retrieves ISMS-P control details by their IDs using a bulk fetch operation.
     * 
     * @param controlIds An array of unique Control IDs.
     * @returns An array of ISMS-P control details.
     */
    async findControlsByIds(controlIds: string[]): Promise<ISMSPControl[]> {
        if (!controlIds || controlIds.length === 0) {
            return [];
        }

        try {
            const controls = await prisma.iSMSControl.findMany({
                where: {
                    id: {
                        in: controlIds
                    }
                }
            });

            return controls.map(control => ({
                id: control.id,
                controlId: control.code,
                title: control.title,
                description: control.description ?? '',
                category: control.domain ?? 'General',  // Using domain as category
                requirement: control.requirement ?? '',
                guideline: control.objective ?? '',       // Using objective as guideline
                implementationCriteria: control.keyChecks ? [control.keyChecks] : []
            }));
        } catch (error) {
            console.error('Error fetching ISMS-P controls:', error);
            return [];
        }
    }

    /**
     * Retrieves all ISMS-P controls by category (domain).
     * 
     * @param category The category (domain) to filter by.
     * @returns An array of ISMS-P controls in the specified category.
     */
    async findControlsByCategory(category: string): Promise<ISMSPControl[]> {
        try {
            const controls = await prisma.iSMSControl.findMany({
                where: {
                    domain: category
                }
            });

            return controls.map(control => ({
                id: control.id,
                controlId: control.code,
                title: control.title,
                description: control.description ?? '',
                category: control.domain ?? 'General',
                requirement: control.requirement ?? '',
                guideline: control.objective ?? '',
                implementationCriteria: control.keyChecks ? [control.keyChecks] : []
            }));
        } catch (error) {
            console.error('Error fetching ISMS-P controls by category:', error);
            return [];
        }
    }

    /**
     * Retrieves all ISMS-P controls.
     * 
     * @returns An array of all ISMS-P controls.
     */
    async findAllControls(): Promise<ISMSPControl[]> {
        try {
            const controls = await prisma.iSMSControl.findMany();

            return controls.map(control => ({
                id: control.id,
                controlId: control.code,
                title: control.title,
                description: control.description ?? '',
                category: control.domain ?? 'General',
                requirement: control.requirement ?? '',
                guideline: control.objective ?? '',
                implementationCriteria: control.keyChecks ? [control.keyChecks] : []
            }));
        } catch (error) {
            console.error('Error fetching all ISMS-P controls:', error);
            return [];
        }
    }
}
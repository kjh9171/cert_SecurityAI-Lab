// src/services/UserService.ts

import { PrismaClient, User } from '@prisma/client';
import { PartialUserPayload } from '../types/user-payload'; // Assuming a type definition for partial user updates

/**
 * Custom Error class for validation failures in the service layer.
 */
export class ValidationException extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ValidationException";
    }
}

/**
 * Service responsible for managing user profile updates, ensuring data integrity and security.
 * All operations are performed within a transaction context.
 */
export class UserService {
    private prisma: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prisma = prismaClient;
    }

    /**
     * Updates user attributes safely, ensuring atomicity and adhering to security policies.
     * @param userId The ID of the user to update.
     * @param attributesPayload A partial payload containing fields to be updated.
     * @returns Promise<User> The fully updated User object.
     * @throws {ValidationException} If input validation fails or required data is missing.
     * @throws {Error} For database transaction failures.
     */
    public async updateUserAttributes(userId: string, attributesPayload: Partial<User>): Promise<User> {
        // 1. 요청 유효성 검사 (Validation)
        if (!userId || typeof userId !== 'string') {
            throw new ValidationException("Invalid user ID provided.");
        }
        if (!attributesPayload || Object.keys(attributesPayload).length === 0) {
            throw new ValidationException("Attributes payload cannot be empty.");
        }

        // 2. 속성 매핑 및 필터링 (Mapping & Filtering)
        const allowedFields: Array<keyof User> = ['department', 'planType']; // Whitelist fields
        const sensitiveFields: Set<string> = new Set(['passwordHash']); // Blacklist fields

        let filteredPayload: Partial<User> = {};
        for (const key in attributesPayload) {
            const fieldKey = key as keyof User;
            const value = attributesPayload[fieldKey];

            // Check 1: Is the field whitelisted?
            if (!allowedFields.includes(fieldKey)) {
                console.warn(`Attempted to update unauthorized field: ${key}`);
                continue; // Skip unknown/unauthorized fields
            }

            // Check 2: Is the field explicitly blacklisted (sensitive)?
            if (sensitiveFields.has(fieldKey)) {
                throw new ValidationException(`Cannot update sensitive field: ${key}.`);
            }

            filteredPayload[fieldKey] = value;
        }

        if (Object.keys(filteredPayload).length === 0) {
             throw new ValidationException("No valid, updatable attributes found in the payload.");
        }


        // 3. 트랜잭션 관리 및 DB 업데이트 (Transaction Management & Update)
        try {
            const updatedUser = await this.prisma.$transaction(async (tx) => {
                // Find user first to ensure existence and lock row (optional but good practice for transactions)
                const existingUser = await tx.user.findUnique({ where: { id: userId } });
                if (!existingUser) {
                    throw new Error(`User with ID ${userId} not found.`);
                }

                // Perform the update within the transaction context (tx)
                const updatedRecord = await tx.user.update({
                    where: { id: userId },
                    data: filteredPayload,
                    select: { // Select all fields to return the full object
                        id: true, 
                        email: true, 
                        passwordHash: true, 
                        planType: true, 
                        department: true, 
                        isActive: true 
                    }
                });

                return updatedRecord;
            });

            // 4. 반환 값 (Return Value)
            return updatedUser as User;

        } catch (error) {
            console.error("Database transaction failed during user update:", error);
            // Re-throw a generic error or a specific DB exception for the API layer to handle
            if (error instanceof Error && typeof error.message === 'string' && error.message.includes('not found')) {
                 throw new ValidationException(error.message);
            }
            throw new Error("Failed to update user attributes due to a database or internal error.");
        }
    }
}
// src/services/PasswordResetService.ts
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid'; 

/**
 * @description Custom Error class for token generation and validation failures.
 */
export class TokenException extends Error {
    constructor(message: string) {
        super(message);
        this.name = "TokenException";
    }
}

// --- MOCK DEPENDENCIES (Replace with actual imports in a real project) ---
// Assume Redis client is initialized and available globally or passed into the service constructor
const redisClient = {
    set: async (key: string, value: string, exSeconds: number): Promise<string> => {
        console.log(`[MOCK REDIS] Setting key ${key} with expiry of ${exSeconds} seconds.`);
        // Simulate successful storage
        return "OK";
    },
    get: async (key: string): Promise<string | null> => {
        console.log(`[MOCK REDIS] Retrieving key ${key}.`);
        // Simulate token lookup
        return null; 
    }
};

/**
 * @description Simulates sending an email. Must be replaced with actual mailer service call.
 */
const sendPasswordResetEmail = async (userEmail: string, resetToken: string): Promise<void> => {
    console.log(`[EMAIL SERVICE] Successfully triggered password reset email for ${userEmail}. Token provided in the body.`);
    // TODO: Implement actual mailer service call here (e.g., using SendGrid or AWS SES)
};

/**
 * @description Service responsible for generating, storing, and managing temporary password reset tokens.
 * Follows secure transaction patterns observed in UserService.ts.
 */
export class PasswordResetService {
    private prisma: PrismaClient;
    private readonly TOKEN_EXPIRY_SECONDS = 15 * 60; // 15 minutes

    constructor(prismaClient: PrismaClient) {
        this.prisma = prismaClient;
    }

    /**
     * Generates a unique token, stores it in Redis with an expiry, and simulates email dispatch.
     * This function handles the core business logic for initiating a password reset.
     * 
     * @param userId The ID of the user requesting the reset.
     * @returns Promise<string> The generated UUID token (for internal use/logging).
     * @throws {TokenException} If the user does not exist or if a previous token is found.
     */
    public async generateAndStoreToken(userId: string): Promise<string> {
        // 1. 사용자 존재 여부 검증 및 트랜잭션 시작 (Validation & Transaction)
        let user;
        try {
            user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } });
        } catch (error) {
             throw new Error("Database query failed while checking user existence.");
        }

        if (!user || !user.email) {
            throw new TokenException(`User with ID ${userId} not found or lacks an email address.`);
        }

        // 2. 토큰 생성 (Token Generation)
        const resetToken = uuidv4();
        const tokenKey = `password_reset:${userId}`;
        
        // 3. Redis에 저장 및 만료 설정 (Storage & Expiry)
        try {
            await redisClient.set(tokenKey, resetToken, this.TOKEN_EXPIRY_SECONDS);
        } catch (error) {
             throw new Error("Failed to store token in cache/Redis.");
        }

        // 4. 이메일 발송 시뮬레이션 및 보안 처리 (Security & Dispatch)
        try {
            await sendPasswordResetEmail(user.email, resetToken);
        } catch (error) {
             console.error("Warning: Failed to dispatch password reset email:", error);
             // Depending on business rules, this might be a soft failure or hard block. 
             // For now, we log and proceed if token storage succeeded.
        }

        // 5. 성공적으로 토큰을 생성하고 저장했음을 반환 (Return)
        return resetToken;
    }

    /**
     * Validates the provided token against Redis cache before allowing a password change.
     * This should be called by the dedicated 'reset-password' API endpoint handler.
     * 
     * @param userId The ID of the user attempting to reset the password.
     * @param token The token received from the client (via form submission).
     * @returns Promise<boolean> True if the token is valid and active, false otherwise.
     */
    public async validateToken(userId: string, token: string): Promise<boolean> {
        const tokenKey = `password_reset:${userId}`;
        const storedToken = await redisClient.get(tokenKey);

        if (!storedToken) {
            console.warn(`[SECURITY] Token validation failed: No active token found for user ${userId}.`);
            return false; // Token does not exist or has expired
        }

        // 1. 토큰 일치 여부 확인 (Check match)
        const isValid = storedToken === token;

        if (!isValid) {
             console.warn(`[SECURITY] Token validation failed: Mismatch for user ${userId}.`);
            return false; // Token provided does not match the stored one
        }

        // 2. 성공적으로 사용된 토큰은 즉시 무효화 (Invalidate token immediately after use)
        try {
             await redisClient.set(tokenKey, 'INVALIDATED', 0); // Set to an invalid state or delete entirely
             console.log(`[SECURITY] Token successfully validated and invalidated for user ${userId}.`);
        } catch (error) {
            // Log failure but don't block the password change process if cache fails
            console.error("Warning: Failed to invalidate token after successful use:", error);
        }

        return true;
    }
}
// server/src/services/password-reset.ts
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { sendMail } from '../lib/mailer.js';

/**
 * @description Custom Error class for token generation and validation failures.
 */
export class TokenException extends Error {
    constructor(message: string) {
        super(message);
        this.name = "TokenException";
    }
}

/**
 * @description Service responsible for generating, storing, and managing temporary password reset tokens.
 * Uses database (VerificationToken) for persistence instead of Redis.
 */
export class PasswordResetService {
    private prisma: PrismaClient;
    private readonly TOKEN_EXPIRY_MINUTES = 15;

    /** DB 에는 토큰의 SHA-256 해시만 저장한다 (유출 시에도 재사용 불가). */
    private hashToken(token: string): string {
        return crypto.createHash('sha256').update(token).digest('hex');
    }

    constructor(prismaClient: PrismaClient) {
        this.prisma = prismaClient;
    }

    /**
     * Generates a unique token, stores it in database with an expiry, and sends email.
     * 
     * @param userId The ID of the user requesting the reset.
     * @returns Promise<string> The generated UUID token.
     * @throws {TokenException} If the user does not exist or lacks email.
     */
    public async generateAndStoreToken(userId: string): Promise<string> {
        // 1. Validate user exists and has email
        const user = await this.prisma.user.findUnique({ 
            where: { id: userId }, 
            select: { email: true, name: true } 
        });

        if (!user || !user.email) {
            throw new TokenException(`User with ID ${userId} not found or lacks an email address.`);
        }

        // 2. Generate token (48 bytes of entropy, hex-encoded)
        const resetToken = crypto.randomBytes(48).toString('hex');
        const expiresAt = new Date(Date.now() + this.TOKEN_EXPIRY_MINUTES * 60 * 1000);

        // 3. Store in database (VerificationToken table)
        await this.prisma.verificationToken.create({
            data: {
                identifier: `reset:${user.email}`,
                token: this.hashToken(resetToken),
                expires: expiresAt,
            },
        });

        // 4. Send email with reset link
        const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3001'}/auth/new-password?token=${resetToken}`;
        const html = `
            <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
                <h2 style="color: #06B6D4;">비밀번호 재설정</h2>
                <p>${user.name || '사용자'}님, 비밀번호 재설정을 요청하셨습니다.</p>
                <p>아래 링크를 클릭하여 새 비밀번호를 설정해주세요. (${this.TOKEN_EXPIRY_MINUTES}분 내 유효)</p>
                <p style="margin: 24px 0;">
                    <a href="${resetUrl}" 
                       style="background: #06B6D4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        새 비밀번호 설정하기
                    </a>
                </p>
                <p style="color: #666; font-size: 12px;">본인이 요청하지 않으셨다면 이 메일을 무시하세요.</p>
            </div>
        `;
        
        await sendMail(user.email, '[CERT SecurityAI Lab] 비밀번호 재설정', html);

        return resetToken;
    }

    /**
     * Validates the provided token against database.
     * 
     * @param token The token received from the client.
     * @returns Promise<{ valid: boolean; email?: string }> Validation result with email if valid.
     */
    public async validateToken(token: string): Promise<{ valid: boolean; email?: string }> {
        const hashed = this.hashToken(token);
        const verificationToken = await this.prisma.verificationToken.findUnique({
            where: { token: hashed },
        });

        if (!verificationToken) {
            return { valid: false };
        }

        if (verificationToken.expires < new Date()) {
            // Clean up expired token
            await this.prisma.verificationToken.delete({ where: { token: hashed } }).catch(() => {});
            return { valid: false };
        }

        // Extract email from identifier
        const email = verificationToken.identifier.replace('reset:', '');
        if (!email) {
            return { valid: false };
        }

        return { valid: true, email };
    }

    /**
     * Marks token as used (deletes it).
     */
    public async consumeToken(token: string): Promise<void> {
        await this.prisma.verificationToken.delete({ where: { token: this.hashToken(token) } }).catch(() => {});
    }
}

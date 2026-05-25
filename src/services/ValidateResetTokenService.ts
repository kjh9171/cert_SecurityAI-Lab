import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();
const redis = new Redis();

export class ValidateResetTokenService {
  /**
   * Validate a reset token and reset the user's password.
   * @param userId - UUID of the user
   * @param token - token received by the user (e.g., from email)
   * @param newPassword - the new password to set
   */
  static async validateAndResetPassword(
    userId: string,
    token: string,
    newPassword: string,
  ): Promise<void> {
    const stored = await redis.get(`pwd-reset:${userId}`);
    if (!stored) {
      throw new Error('Reset token not found or expired');
    }
    const data = JSON.parse(stored);
    if (data.token !== token) {
      throw new Error('Invalid reset token');
    }
    // Token is valid - update password hash
    const passwordHash = await this.hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    // Invalidate token immediately
    await redis.del(`pwd-reset:${userId}`);
  }

  private static async hashPassword(password: string): Promise<string> {
    // Assuming bcrypt is used in the project
    const bcrypt = await import('bcrypt');
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }
}

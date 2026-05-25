import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { PasswordResetService } from '../../../services/PasswordResetService';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ message: 'Missing required field: userId' });
  }

  try {
    const prisma = new PrismaClient();
    const passwordResetService = new PasswordResetService(prisma);
    await passwordResetService.generateAndStoreToken(userId);
    // Successful stored and emailed (simulation)
    return res.status(200).json({ message: 'Password reset token generated and sent' });
  } catch (error: any) {
    if (error.message && error.message.includes('not found')) {
      return res.status(404).json({ message: error.message });
    }
    // For other errors, return 500 with message
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}

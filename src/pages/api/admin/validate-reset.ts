import { NextApiRequest, NextApiResponse } from 'next';
import { ValidateResetTokenService } from '../../../services/ValidateResetTokenService';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { userId, token, newPassword } = req.body;
  if (!userId || !token || !newPassword) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    await ValidateResetTokenService.validateAndResetPassword(userId, token, newPassword);
    return res.status(200).json({ message: 'Password reset successful' });
  } catch (error: any) {
    const status = error.message.includes('not found') ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
}

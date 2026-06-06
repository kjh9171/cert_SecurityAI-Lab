import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);
  if (!session?.user?.email) {
    return res.status(401).json({ message: 'Unauthenticated' });
  }

  // GET - Return user profile
  if (req.method === 'GET') {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email as string },
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        role: true,
        company: true,
        phone: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json(user);
  }

  // PATCH - Update user profile (name, company, phone)
  if (req.method === 'PATCH') {
    const { name, company, phone } = req.body;

    const updateData: Record<string, string> = {};
    if (name !== undefined) updateData.name = name;
    if (company !== undefined) updateData.company = company;
    if (phone !== undefined) updateData.phone = phone;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const user = await prisma.user.update({
      where: { email: session.user.email as string },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        role: true,
        company: true,
        phone: true,
        createdAt: true,
      },
    });

    return res.status(200).json(user);
  }

  return res.status(405).json({ message: 'Method Not Allowed' });
}

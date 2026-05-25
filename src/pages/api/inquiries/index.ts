import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    // Create new inquiry
    const { title, content, userId } = req.body;
    if (!title || !content || !userId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    try {
      const inquiry = await prisma.inquiry.create({
        data: { title, content, userId },
      });
      // Send Telegram notification (async, ignore failures)
      sendTelegramMessage(`🆕 새 문의가 접수되었습니다\n제목: ${title}\n사용자ID: ${userId}`);
      return res.status(201).json(inquiry);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Failed to create inquiry' });
    }
  } else if (req.method === 'GET') {
    // List inquiries (admin view)
    try {
      const inquiries = await prisma.inquiry.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { email: true, name: true } } },
      });
      return res.status(200).json(inquiries);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Failed to fetch inquiries' });
    }
  } else {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }
}

// Simple Telegram notifier – reads token & chat ID from env variables
async function sendTelegramMessage(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  } catch (e) {
    console.error('Telegram notification failed', e);
  }
}

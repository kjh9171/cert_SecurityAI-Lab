import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return NextResponse.json({ inquiries: [] });
  }

  if (session.user.role === 'ADMIN') {
    const inquiries = await prisma.inquiry.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ inquiries });
  }

  const inquiries = await prisma.inquiry.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ inquiries });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const { title, content, name, email } = await req.json();
  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
  }

  let userId: string | null = session?.user?.id || null;
  let guestName: string | null = null;
  let guestEmail: string | null = null;
  let isRegisteredUser = !!userId;

  if (!userId && name && email) {
    guestName = name;
    guestEmail = email;
  }

  if (!userId && !guestName) {
    return NextResponse.json({ message: '로그인이 필요하거나 이름/이메일이 필요합니다' }, { status: 400 });
  }

    const inquiryData: any = {
      title,
      content,
    };
    if (userId !== null && userId !== undefined) {
      inquiryData.userId = userId;
    }
    if (guestName !== null && guestName !== undefined) {
      inquiryData.guestName = guestName;
    }
    if (guestEmail !== null && guestEmail !== undefined) {
      inquiryData.guestEmail = guestEmail;
    }

    const inquiry = await prisma.inquiry.create({
      data: inquiryData,
    });

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  let telegramSent = false;

  if (botToken && chatId) {
    try {
      const senderName = name || session?.user?.name || '게스트';
      const senderEmail = email || session?.user?.email || '이메일없음';
      const userStatus = isRegisteredUser ? '🔵 가입회원' : '⚪ 비회원';
      const text = `📬 신규 문의사항\n\n${userStatus}\n👤 ${senderName} (${senderEmail})\n📝 제목: ${title}\n📄 내용: ${content.substring(0, 500)}`;
      
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
      });
      telegramSent = true;

      await prisma.inquiry.update({
        where: { id: inquiry.id },
        data: { telegramSent: true },
      });
    } catch {
      // Telegram 실패 시 무시
    }
  }

  return NextResponse.json({ 
    inquiry, 
    telegramSent,
    isRegisteredUser,
    message: isRegisteredUser ? undefined : '비회원 문의가 정상 접수되었습니다.'
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한 필요' }, { status: 403 });
  }

  const { id, answer, status } = await req.json();
  if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });

  const inquiry = await prisma.inquiry.update({
    where: { id },
    data: {
      answer: answer || undefined,
      status: status || undefined,
      answeredBy: answer ? session.user.id : undefined,
      answeredAt: answer ? new Date() : undefined,
    },
  });

  return NextResponse.json({ inquiry });
}

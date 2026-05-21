import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  
  // 로그인하지 않은 사용자는 자신의 문의만 볼 수 없으므로 빈 배열 반환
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
  if (!name || !email) {
    return NextResponse.json({ message: '이름과 이메일 필요' }, { status: 400 });
  }

  // 로그인한 사용자인지 확인
  let userId = session?.user?.id;
  let isRegisteredUser = false;

  // 로그인하지 않은 경우, 이메일로 기존 사용자 확인
  if (!userId) {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      isRegisteredUser = true;
      userId = existingUser.id;
    }
  } else {
    isRegisteredUser = true;
  }

  // 등록된 사용자가 아니면 게스트용 임시 사용자 생성 또는 guest userId 사용
  if (!userId) {
    // 게스트 문의를 위해 임시 사용자 생성 (이메일 기반)
    const guestUser = await prisma.user.upsert({
      where: { email: `guest_${email}` },
      create: {
        email: `guest_${email}`,
        name: name,
        role: 'USER',
        plan: 'FREE',
      },
      update: {
        name: name,
      },
    });
    userId = guestUser.id;
  }

  const inquiry = await prisma.inquiry.create({
    data: {
      userId,
      title,
      content,
    },
  });

  // Telegram 발송
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  let telegramSent = false;

  if (botToken && chatId) {
    try {
      const senderName = name || '게스트';
      const senderEmail = email || '이메일없음';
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
    message: isRegisteredUser ? undefined : '회원가입하지 않은 이메일입니다. 문의는 정상 접수되었습니다.'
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

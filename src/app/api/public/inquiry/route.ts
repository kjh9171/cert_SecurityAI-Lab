import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPublicInquiryNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, content } = body;

    if (!name || !email || !content) {
      return NextResponse.json({ error: '이름, 이메일, 내용은 필수입니다.' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: '유효한 이메일을 입력해주세요.' }, { status: 400 });
    }

    let existingUser = await prisma.user.findUnique({ where: { email } });

    if (!existingUser) {
      existingUser = await prisma.user.create({
        data: {
          name,
          email,
          status: 'PENDING_VERIFICATION',
          isActive: false,
        },
      });
    }

    const title = `[1:1 문의] ${name}`;
    const post = await prisma.board.create({
      data: {
        userId: existingUser.id,
        title,
        content,
        category: 'QNA',
        isPublic: false,
        isPinned: false,
      },
    });

    sendPublicInquiryNotification(
      email,
      name,
      title,
      content,
      post.id
    ).catch(err => console.error('텔레그램 알림 실패:', err));

    return NextResponse.json({
      success: true,
      message: '문의가 등록되었습니다. 답변은 등록하신 이메일로 안내드립니다.',
    });
  } catch (error) {
    console.error('공개 문의 생성 오류:', error);
    return NextResponse.json({ error: '문의 등록 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

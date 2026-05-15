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

    // 문의만 남긴 더미 User 생성 방지 - Board에만 저장
    // 실제 서비스 이용은 회원가입 후 플랜에 따라 진행
    const anonymousUser = await prisma.user.findFirst({
      where: { email: 'inquiry@anonymous.local' },
    });

    let userId: string;
    if (!anonymousUser) {
      const created = await prisma.user.create({
        data: {
          name: '문의 사용자',
          email: 'inquiry@anonymous.local',
          status: 'INACTIVE',
          isActive: false,
          hashedPassword: null,
        },
      });
      userId = created.id;
    } else {
      userId = anonymousUser.id;
    }

    const title = `[1:1 문의] ${name} (${email})`;
    const post = await prisma.board.create({
      data: {
        userId,
        title,
        content,
        category: 'QNA',
        isPublic: false,
        isPinned: false,
        contactEmail: email,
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

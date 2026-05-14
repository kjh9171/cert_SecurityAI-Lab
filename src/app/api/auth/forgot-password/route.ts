import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPasswordResetInquiryNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: '이메일이 필요합니다.' }, { status: 400 });
    }

    const response = {
      success: true,
      message: '비밀번호 초기화 문의가 접수되었습니다. 관리자가 확인 후 조치해 드립니다.',
    };

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(response);
    }

    const title = `[비밀번호 초기화 요청] ${email}`;
    const content = `안녕하세요, 비밀번호 초기화를 요청합니다.\n\n요청 이메일: ${email}\n요청 일시: ${new Date().toLocaleString('ko-KR')}`;

    const inquiry = await prisma.board.create({
      data: {
        title,
        content,
        category: 'QNA',
        isPublic: false,
        userId: user.id,
      },
    });

    await sendPasswordResetInquiryNotification(email, inquiry.id, title);

    return NextResponse.json(response);
  } catch (error) {
    console.error('Forgot password inquiry error:', error);
    return NextResponse.json(
      { error: '문의 요청 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

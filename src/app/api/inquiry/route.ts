import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// 문의 폼 제출
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, subject, message } = body;

    // 유효성 검사
    if (!email || !message) {
      return NextResponse.json(
        { error: '이메일과 메시지는 필수입니다.' },
        { status: 400 }
      );
    }

    // 이메일 형식 체크
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '올바른 이메일 주소를 입력해주세요.' },
        { status: 400 }
      );
    }

    // DB 에 문의 저장
    const inquiry = await prisma.board.create({
      data: {
        userId: '', // 비회원문의인 경우 null
        title: subject || '문의사항',
        content: message,
        category: 'INQUIRY',
        isPublic: false,
        contactEmail: email,
      },
    });

    // 성공 응답
    return NextResponse.json({
      success: true,
      message: '문의가 접수되었습니다. shortly 내에 답변드리겠습니다.',
      inquiryId: inquiry.id,
    });
  } catch (error) {
    console.error('문의 전송 오류:', error);
    
    // 에러 처리 - 최소한 메시지는 반환
    const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    
    return NextResponse.json(
      { 
        success: false, 
        error: errorMessage,
        message: '문의 전송 중 오류가 발생했습니다.'
      },
      { status: 500 }
    );
  }
}

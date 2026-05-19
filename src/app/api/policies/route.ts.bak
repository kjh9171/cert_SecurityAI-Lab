import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// 정책 목록 조회
export async function GET() {
  try {
    const policies = await prisma.policy.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        history: {
          take: 1, // 최신 버전만 포함
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    return NextResponse.json(policies);
  } catch (error) {
    console.error('정책 조회 오류:', error);
    return NextResponse.json(
      { error: '정책 조회 실패' },
      { status: 500 }
    );
  }
}

// 정책 생성
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await request.json();
    const { title, type, content, version = 1, isActive = false } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: '제목과 내용은 필수입니다.' },
        { status: 400 }
      );
    }

    const policy = await prisma.policy.create({
      data: {
        title,
        type: type || 'TERMS',
        content,
        version,
        isActive,
      },
    });

    return NextResponse.json(policy);
  } catch (error) {
    console.error('정책 생성 오류:', error);
    return NextResponse.json(
      { error: '정책 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// 정책 상세 조회
export async function GET(
  request: NextRequest,
  params: Promise<{ id: string }>
) {
  try {
    const { id } = await params;

    const policy = await prisma.policy.findUnique({
      where: { id },
      include: {
        history: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!policy) {
      return NextResponse.json(
        { error: '정책을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json(policy);
  } catch (error) {
    console.error('정책 조회 오류:', error);
    return NextResponse.json(
      { error: '정책 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// 정책 수정
export async function PUT(
  request: NextRequest,
  params: Promise<{ id: string }>
) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, content, version, isActive, publishStartAt, publishEndAt } = body;

    // 버전 관리: 기존 버전 + 1
    const existingPolicy = await prisma.policy.findUnique({
      where: { id },
    });

    let newVersion = version || (existingPolicy ? existingPolicy.version + 1 : 1);

    // 새 버전的历史 기록 생성
    await prisma.policyHistory.create({
      data: {
        policyId: id,
        title: title || existingPolicy?.title || '',
        content: content || existingPolicy?.content || '',
        version: newVersion,
        changeNote: '수정됨',
      },
    });

    // 본 정책을 업데이트
    const updatedPolicy = await prisma.policy.update({
      where: { id },
      data: {
        title,
        content,
        version: newVersion,
        isActive,
        publishStartAt,
        publishEndAt,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json(updatedPolicy);
  } catch (error) {
    console.error('정책 수정 오류:', error);
    return NextResponse.json(
      { error: '정책 수정 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// 정책 삭제
export async function DELETE(
  request: NextRequest,
  params: Promise<{ id: string }>
) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await params;

    // soft delete - isActive 를 false 로 변경
    await prisma.policy.update({
      where: { id },
      data: {
        isActive: false,
        publishStartAt: null,
        publishEndAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, message: '정책이 비활성화되었습니다.' });
  } catch (error) {
    console.error('정책 삭제 오류:', error);
    return NextResponse.json(
      { error: '정책 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

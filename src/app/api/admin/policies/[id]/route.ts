import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, content, isActive, publishStartAt, publishEndAt, type, changeNote } = body;

    // 기존 정책 정보 가져오기
    const existingPolicy = await prisma.policy.findUnique({
      where: { id: params.id },
    });

    if (!existingPolicy) {
      return NextResponse.json({ error: '정책을 찾을 수 없습니다' }, { status: 404 });
    }

    // 이력 저장 (버전이 변경되거나 내용이 다를 때)
    if (existingPolicy.content !== content || existingPolicy.title !== title) {
      await prisma.policyHistory.create({
        data: {
          policyId: params.id,
          title: existingPolicy.title,
          content: existingPolicy.content,
          version: existingPolicy.version,
          changeNote: changeNote || '버전 업데이트',
          createdBy: session.user.name || session.user.email || '관리자',
        },
      });
    }

    // 만약 isActive를 true로 변경한다면 같은 타입의 다른 정책 비활성화
    if (isActive === true && type) {
      await prisma.policy.updateMany({
        where: { type, isActive: true, id: { not: params.id } },
        data: { isActive: false },
      });
    }

    const policy = await prisma.policy.update({
      where: { id: params.id },
      data: {
        title,
        content,
        isActive,
        publishStartAt: publishStartAt ? new Date(publishStartAt) : null,
        publishEndAt: publishEndAt ? new Date(publishEndAt) : null,
        version: existingPolicy.content !== content ? existingPolicy.version + 1 : existingPolicy.version,
      },
    });

    return NextResponse.json(policy);
  } catch (error) {
    console.error('Failed to update policy:', error);
    return NextResponse.json({ error: '정책 수정 실패' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    await prisma.policy.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete policy:', error);
    return NextResponse.json({ error: '정책 삭제 실패' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const policies = await prisma.policy.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(policies);
  } catch (error) {
    console.error('Failed to fetch policies:', error);
    return NextResponse.json({ error: '정책 조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, type, content, isActive, publishStartAt, publishEndAt } = body;

    const lastPolicy = await prisma.policy.findFirst({
      where: { type },
      orderBy: { version: 'desc' },
    });

    const nextVersion = (lastPolicy?.version || 0) + 1;

    // 만약 isActive가 true라면 해당 타입의 다른 정책들은 비활성화
    if (isActive) {
      await prisma.policy.updateMany({
        where: { type, isActive: true },
        data: { isActive: false },
      });
    }

    const policy = await prisma.policy.create({
      data: {
        title,
        type,
        content,
        isActive,
        version: nextVersion,
        publishStartAt: publishStartAt ? new Date(publishStartAt) : null,
        publishEndAt: publishEndAt ? new Date(publishEndAt) : null,
      },
    });

    return NextResponse.json(policy);
  } catch (error) {
    console.error('Failed to create policy:', error);
    return NextResponse.json({ error: '정책 생성 실패' }, { status: 500 });
  }
}

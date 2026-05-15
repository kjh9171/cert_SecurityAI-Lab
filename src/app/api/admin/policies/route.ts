import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, type, content, publishStartAt, publishEndAt, isActive } = body;

    if (!title || !content || !type) {
      return NextResponse.json({ error: '제목, 내용, 타입은 필수입니다' }, { status: 400 });
    }

    const latestPolicy = await prisma.policy.findFirst({
      where: { type },
      orderBy: { version: 'desc' },
    });

    const nextVersion = latestPolicy ? latestPolicy.version + 1 : 1;

    const policy = await prisma.policy.create({
      data: {
        title,
        type,
        content,
        version: nextVersion,
        isActive: isActive ?? false,
        publishStartAt: publishStartAt ? new Date(publishStartAt) : null,
        publishEndAt: publishEndAt ? new Date(publishEndAt) : null,
      },
    });

    return NextResponse.json(policy, { status: 201 });
  } catch (error) {
    console.error('Failed to create policy:', error);
    return NextResponse.json({ error: '정책 생성 실패' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    const where = type ? { type } : {};

    const policies = await prisma.policy.findMany({
      where,
      orderBy: [
        { type: 'asc' },
        { version: 'desc' },
      ],
    });

    return NextResponse.json(policies);
  } catch (error) {
    console.error('Failed to fetch policies:', error);
    return NextResponse.json({ error: '정책 조회 실패' }, { status: 500 });
  }
}

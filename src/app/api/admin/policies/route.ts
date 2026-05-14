import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST: 정책 생성 (개인정보처리방침, 이용약관)
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, type, content, version, isActive } = body;

    if (!title || !content) {
      return NextResponse.json({ error: '제목과 내용은 필수입니다' }, { status: 400 });
    }

    const policy = await prisma.policy.create({
      data: {
        title,
        type: type || 'TERMS',
        content,
        version: version ?? 1,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(policy, { status: 201 });
  } catch (error) {
    console.error('Failed to create policy:', error);
    return NextResponse.json({ error: '정책 생성 실패' }, { status: 500 });
  }
}

// GET: 정책 목록 조회
export async function GET() {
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

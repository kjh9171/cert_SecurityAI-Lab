import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;

    const errors = await prisma.scriptError.findMany({
      where: { scriptId: id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(errors);
  } catch (error) {
    console.error('Failed to fetch script errors:', error);
    return NextResponse.json({ error: '에러 기록 조회 실패' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
        const { errorMessage, fixed, fixDescription } = body;

        if (!errorMessage) {
          return NextResponse.json({ error: '에러 메시지는 필수입니다' }, { status: 400 });
        }

        const scriptError = await prisma.scriptError.create({
          data: {
            scriptId: id,
            errorMessage,
            fixed: fixed || false,
            fixDescription: fixDescription || null,
            createdBy: session.user.email || 'admin',
          },
        });

    return NextResponse.json(scriptError);
  } catch (error) {
    console.error('Failed to create script error:', error);
    return NextResponse.json({ error: '에러 기록 생성 실패' }, { status: 500 });
  }
}
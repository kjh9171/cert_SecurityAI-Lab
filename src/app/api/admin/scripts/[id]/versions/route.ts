import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST: 스크립트 버전 생성 (업데이트)
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { scriptId, version, content, changeNote } = body;

    if (!scriptId || !version) {
      return NextResponse.json({ error: '스크립트 ID와 버전은 필수입니다' }, { status: 400 });
    }

    // 최신 버전 조회
    const latestVersion = await prisma.scriptVersion.findFirst({
      where: { scriptId },
      orderBy: { version: 'desc' },
    });

    const nextVersion = parseInt(version) || (latestVersion ? latestVersion.version + 1 : 1);

    // 스크립트 버전 생성
    const newVersion = await prisma.scriptVersion.create({
      data: {
        scriptId,
        version: nextVersion,
        content: content || '',
        changeNote: changeNote || '버전 업데이트',
        createdBy: session.user.email || 'admin',
      },
    });

    return NextResponse.json(newVersion, { status: 201 });
  } catch (error) {
    console.error('Failed to create script version:', error);
    return NextResponse.json({ error: '스크립트 버전 생성 실패' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: 스크립트의 버전 목록 조회
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const url = new URL(request.url);
    const scriptId = url.searchParams.get('scriptId');

    if (!scriptId) {
      return NextResponse.json({ error: 'scriptId가 필요합니다' }, { status: 400 });
    }

    const versions = await prisma.scriptVersion.findMany({
      where: { scriptId },
      orderBy: { version: 'desc' },
    });

    return NextResponse.json(versions);
  } catch (error) {
    console.error('Failed to fetch script versions:', error);
    return NextResponse.json({ error: '버전 조회 실패' }, { status: 500 });
  }
}

// POST: 스크립트 버전 추가
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { scriptId, content, changeNote } = body;

    if (!scriptId || !content) {
      return NextResponse.json({ error: 'scriptId와 내용은 필수입니다' }, { status: 400 });
    }

    // 현재 최신 버전 조회
    const latestVersion = await prisma.scriptVersion.findFirst({
      where: { scriptId },
      orderBy: { version: 'desc' },
    });

    const nextVersion = (latestVersion ? latestVersion.version : 0) + 1;

    const version = await prisma.scriptVersion.create({
      data: {
        scriptId,
        version: nextVersion,
        content,
        changeNote: changeNote || `버전 ${nextVersion} 업데이트`,
        createdBy: session.user.email || 'admin',
      },
    });

    return NextResponse.json(version, { status: 201 });
  } catch (error) {
    console.error('Failed to create script version:', error);
    return NextResponse.json({ error: '버전 생성 실패' }, { status: 500 });
  }
}

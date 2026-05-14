import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id, version } = await params;
    const versionNum = parseInt(version);

    if (isNaN(versionNum)) {
      return NextResponse.json({ error: '잘못된 버전 번호' }, { status: 400 });
    }

    const scriptVersion = await prisma.scriptVersion.findFirst({
      where: { 
        scriptId: id,
        version: versionNum,
      },
    });

    if (!scriptVersion) {
      return NextResponse.json({ error: '버전을 찾을 수 없습니다' }, { status: 404 });
    }

    return NextResponse.json(scriptVersion);
  } catch (error) {
    console.error('Failed to fetch script version:', error);
    return NextResponse.json({ error: '버전 조회 실패' }, { status: 500 });
  }
}
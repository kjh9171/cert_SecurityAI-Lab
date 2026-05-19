import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const versions = await prisma.scriptVersion.findMany({
      where: { scriptId: params.id },
      orderBy: { version: 'desc' },
    });

    return NextResponse.json(versions);
  } catch (error) {
    console.error('Failed to fetch script versions:', error);
    return NextResponse.json({ error: '버전 정보 조회 실패' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { content, changeNote } = body;

    const result = await prisma.$transaction(async (tx) => {
      // 최신 버전 번호 확인
      const lastVersion = await tx.scriptVersion.findFirst({
        where: { scriptId: params.id },
        orderBy: { version: 'desc' },
      });

      const nextVersion = (lastVersion?.version || 0) + 1;

      // 새 버전 생성
      const newVersion = await tx.scriptVersion.create({
        data: {
          scriptId: params.id,
          version: nextVersion,
          content,
          changeNote,
          createdBy: session.user.email || 'admin',
        },
      });

      // 메인 스크립트의 content와 updatedAt 업데이트
      await tx.script.update({
        where: { id: params.id },
        data: { content },
      });

      return newVersion;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to create script version:', error);
    return NextResponse.json({ error: '버전 생성 실패' }, { status: 500 });
  }
}

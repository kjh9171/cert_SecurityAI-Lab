import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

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
    const { content, changeNote } = body;

    if (!content) {
      return NextResponse.json({ error: '스크립트 내용이 필요합니다' }, { status: 400 });
    }

    // 트랜잭션으로 버전 생성 및 기존 버전 비활성화
    const newScript = await prisma.$transaction(async (tx) => {
      // 현재 최고 버전 번호 조회
      const latest = await tx.scriptVersion.findFirst({
        where: { scriptId: id },
        orderBy: { version: 'desc' },
      });
      const newVersion = (latest?.version || 0) + 1;

      // 기존 버킷은 모두 비활성화
      await tx.scriptVersion.updateMany({
        where: { scriptId: id, isActive: true },
        data: { isActive: false },
      });

      // 새 버전 생성
      const version = await tx.scriptVersion.create({
        data: {
          scriptId: id,
          version: newVersion,
          content,
          changeNote: changeNote || `버전 ${newVersion} 추가`,
          isActive: true,
          createdBy: session.user.email || 'admin',
        },
      });

      return version;
    });

    return NextResponse.json(newScript);
  } catch (error) {
    console.error('Failed to create script version:', error);
    return NextResponse.json({ error: '버전 생성 실패' }, { status: 500 });
  }
}

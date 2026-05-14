import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, category, osType, content, isActive, vulnerabilityCount, changeNote } = body;

    const validAssetTypes = ['SERVER_UNIX', 'SERVER_WINDOWS', 'WORKSTATION', 'NETWORK_DEVICE', 'SECURITY_DEVICE', 'CLOUD_AWS', 'CLOUD_AZURE', 'CLOUD_GCP'];
    const finalCategory = category && validAssetTypes.includes(category) ? category : undefined;

    // 기존 스크립트 조회
    const existing = await prisma.script.findUnique({
      where: { id },
      select: {
        id: true,
        category: true,
        createdAt: true,
        updatedAt: true,
        name: true,
        isActive: true,
        description: true,
        osType: true,
        createdBy: true,
      },
    });
    if (!existing) {
      return NextResponse.json({ error: '스크립트를 찾을 수 없습니다' }, { status: 404 });
    }

    // content가 변경되면 새 버전 생성
    let result;
    const existingContent = body.content;
    if (content && content !== existingContent) {
      result = await prisma.$transaction(async (tx) => {
        // 최신 버전 번호 조회
        const latestVersion = await tx.scriptVersion.findFirst({
          where: { scriptId: id },
          orderBy: { version: 'desc' },
        });
        const newVersion = (latestVersion?.version || 0) + 1;

        // 스크립트 업데이트
        const updated = await tx.script.update({
          where: { id },
          data: {
            ...(name !== undefined && { name }),
            ...(description !== undefined && { description }),
            ...(finalCategory && { category: finalCategory }),
            ...(osType !== undefined && { osType }),
            ...(content !== undefined && { content }),
            ...(isActive !== undefined && { isActive }),
            ...(vulnerabilityCount !== undefined && { vulnerabilityCount }),
          },
        });

        // 새 버전 생성
        await tx.scriptVersion.create({
          data: {
            scriptId: id,
            version: newVersion,
            content: content,
            changeNote: changeNote || `버전 ${newVersion} 업데이트`,
            createdBy: session.user.email || 'admin',
          },
        });

        return updated;
      });
    } else {
      // content 변경 없으면 일반 업데이트
      result = await prisma.script.update({
        where: { id },
        data: {
          ...(name !== undefined && { name }),
          ...(description !== undefined && { description }),
          ...(finalCategory && { category }),
          ...(osType !== undefined && { osType }),
          ...(isActive !== undefined && { isActive }),
          ...(vulnerabilityCount !== undefined && { vulnerabilityCount }),
          ...(content !== undefined && { content }),
        },
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('스크립트 수정 실패:', error);
    return NextResponse.json({ error: '수정 실패' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    const existing = await prisma.script.findUnique({
      where: { id },
      select: {
        id: true,
        category: true,
        createdAt: true,
        updatedAt: true,
        name: true,
        isActive: true,
        description: true,
        osType: true,
        createdBy: true,
      },
    });
    if (!existing) {
      return NextResponse.json({ error: '스크립트를 찾을 수 없습니다' }, { status: 404 });
    }

    // 버전과 에러 로그도 함께 삭제 (cascade)
    await prisma.script.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('스크립트 삭제 실패:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}
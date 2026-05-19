import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT: 스크립트 정보 수정 (이름, 설명, 카테고리, 상태)
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, description, category, osType, content, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: '스크립트 ID가 필요합니다' }, { status: 400 });
    }

    const validAssetTypes = ['SERVER_UNIX', 'SERVER_WINDOWS', 'WORKSTATION', 'NETWORK_DEVICE', 'SECURITY_DEVICE', 'CLOUD_AWS', 'CLOUD_AZURE', 'CLOUD_GCP'];
    const finalCategory = validAssetTypes.includes(category) ? category : 'SERVER_UNIX';
    const finalOsType = osType || 'LINUX';

    // 스크립트 업데이트
// 스크립트 정보 수정 및 버전 관리
const script = await prisma.$transaction(async (tx) => {
  // 1. 스크립트 기본 정보 업데이트
  await tx.script.update({
    where: { id },
    data: {
      name,
      description,
      category: finalCategory,
      osType: finalOsType,
      isActive,
    },
  });

  // 2. 스크립트 콘텐츠 변경 감지 및 새 버전 생성 (핵심 로직)
  if (content && content !== undefined) {
    const existingVersions = await tx.scriptVersion.findMany({
      where: { scriptId: id },
      orderBy: { createdAt: 'desc' },
      take: 1, // 최신 버전만 비교
    });

    // 단순 문자열 비교가 아닌, 실제 변경이 발생했는지 확인하는 로직 필요 (여기서는 간단히 내용 존재 여부로 판단)
    if (!existingVersions.length || existingVersions[0].content !== content) {
      const newVersion = await tx.scriptVersion.create({
        data: {
          scriptId: id,
          version: Math.max(
            ...(await tx.scriptVersion.findMany({ where: { scriptId: id } })).map(v => v.version), 1
          ) + 1, // 버전 번호 증가
          content: content,
          changeNote: body.changeNote || '수정됨', // 변경 노트 사용
          createdBy: session.user.email || 'admin',
        },
      });
      return newVersion;
    }
  }

  // 3. 업데이트된 스크립트 정보 반환
  const updatedScript = await tx.script.findUnique({ where: { id } });
  return updatedScript;
});
  } catch (error) {
    console.error('Failed to update script:', error);
    return NextResponse.json({ error: '스크립트 수정 실패' }, { status: 500 });
  }
}

// DELETE: 스크립트 삭제
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: '스크립트 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.script.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '스크립트가 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete script:', error);
    return NextResponse.json({ error: '스크립트 삭제 실패' }, { status: 500 });
  }
}

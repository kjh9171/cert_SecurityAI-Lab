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
    const script = await prisma.script.update({
      where: { id },
      data: {
        name,
        description,
        category: finalCategory,
        osType: finalOsType,
        isActive,
      },
    });

    return NextResponse.json(script);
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

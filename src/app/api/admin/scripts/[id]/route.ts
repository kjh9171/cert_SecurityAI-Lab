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
    const { name, description, category, osType, content, isActive, vulnerabilityCount } = body;

    const existing = await prisma.script.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '스크립트를 찾을 수 없습니다' }, { status: 404 });
    }

    const validAssetTypes = ['SERVER_UNIX', 'SERVER_WINDOWS', 'WORKSTATION', 'NETWORK_DEVICE', 'SECURITY_DEVICE', 'CLOUD_AWS', 'CLOUD_AZURE', 'CLOUD_GCP'];
    const finalCategory = category && validAssetTypes.includes(category) ? category : undefined;

    const updated = await prisma.script.update({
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

    return NextResponse.json(updated);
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
    const existing = await prisma.script.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: '스크립트를 찾을 수 없습니다' }, { status: 404 });
    }

    await prisma.script.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('스크립트 삭제 실패:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}

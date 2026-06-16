import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';
import { logActivity } from '@/lib/activity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20')));
    const search = searchParams.get('search') || '';
    const skip = (page - 1) * pageSize;

    if (id) {
      const topology = await prisma.networkTopology.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });
      if (!topology) {
        return NextResponse.json({ message: '구성도를 찾을 수 없습니다.' }, { status: 404 });
      }
      return NextResponse.json({ topology });
    }

    const where = search
      ? { name: { contains: search, mode: 'insensitive' as const } }
      : {};

    const [topologies, total] = await Promise.all([
      prisma.networkTopology.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.networkTopology.count({ where }),
    ]);

    return NextResponse.json({
      topologies,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('[Admin NetworkTopology GET Error]', error);
    return NextResponse.json({ message: '네트워크 구성도 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.networkTopology.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!existing) {
      return NextResponse.json({ message: '구성도가 존재하지 않습니다.' }, { status: 404 });
    }

    await prisma.networkTopology.delete({ where: { id } });

    await logActivity({
      userId: guard.user!.id,
      type: 'NETWORK_DIAGRAM_DELETE',
      action: `관리자가 사용자 "${existing.user.name || existing.user.email}"의 네트워크 구성도 "${existing.name}"을(를) 삭제함`,
      target: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Admin NetworkTopology DELETE Error]', error);
    return NextResponse.json({ message: '네트워크 구성도 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

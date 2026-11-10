import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { checkAssetLimit } from '@/lib/plan-guard';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

    const assets = await prisma.asset.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { diagnostics: true, reports: true, scanScripts: true },
        },
      },
    });

    return NextResponse.json({ assets });
  } catch (error) {
    console.error('[Asset GET Error]', error);
    return NextResponse.json({ message: '자산 목록을 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

    const limit = await checkAssetLimit(session.user.id);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          message: limit.reason || '자산 등록 한도를 초과했습니다.',
          code: limit.code || 'ASSET_LIMIT_REACHED',
          upgrade: true,
          used: limit.used,
          max: limit.max,
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      name,
      type,
      address,
      description,
      location,
      os,
      tags,
      managerName,
      responsiblePerson,
      serverAdmin,
      ipAddresses,
      networkZone,
    } = body;

    if (!name || !type || !address) {
      return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
    }

    const asset = await prisma.asset.create({
      data: {
        userId: session.user.id,
        name,
        type,
        address,
        description: description || null,
        location: location || null,
        os: os || null,
        tags: tags || null,
        managerName: managerName || null,
        responsiblePerson: responsiblePerson || null,
        serverAdmin: serverAdmin || null,
        ipAddresses: Array.isArray(ipAddresses) ? ipAddresses : [],
        networkZone: networkZone || null,
      },
    });

    return NextResponse.json({ asset });
  } catch (error) {
    console.error('[Asset POST Error]', error);
    return NextResponse.json({ message: '자산 저장 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

    const body = await req.json();
    const {
      id,
      name,
      type,
      address,
      description,
      location,
      os,
      tags,
      status,
      managerName,
      responsiblePerson,
      serverAdmin,
      ipAddresses,
      networkZone,
    } = body;

    if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (type !== undefined) updateData.type = type;
    if (address !== undefined) updateData.address = address;
    if (description !== undefined) updateData.description = description || null;
    if (location !== undefined) updateData.location = location || null;
    if (os !== undefined) updateData.os = os || null;
    if (tags !== undefined) updateData.tags = tags || null;
    if (status !== undefined) updateData.status = status;
    if (managerName !== undefined) updateData.managerName = managerName || null;
    if (responsiblePerson !== undefined) updateData.responsiblePerson = responsiblePerson || null;
    if (serverAdmin !== undefined) updateData.serverAdmin = serverAdmin || null;
    if (ipAddresses !== undefined) updateData.ipAddresses = Array.isArray(ipAddresses) ? ipAddresses : [];
    if (networkZone !== undefined) updateData.networkZone = networkZone || null;

    const asset = await prisma.asset.update({
      where: { id, userId: session.user.id },
      data: updateData,
    });

    return NextResponse.json({ asset });
  } catch (error) {
    console.error('[Asset PATCH Error]', error);
    return NextResponse.json({ message: '자산 수정 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });

    await prisma.asset.delete({ where: { id, userId: session.user.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Asset DELETE Error]', error);
    return NextResponse.json({ message: '자산 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

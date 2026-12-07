import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

export async function GET(req: Request) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  const { searchParams } = new URL(req.url);
  const assetType = searchParams.get('assetType');
  const version = searchParams.get('version');
  const downloaded = searchParams.get('downloaded');

  const where: Prisma.ScanScriptWhereInput = {};
  
  if (assetType) {
    where.assetType = assetType;
  }
  
  if (version) {
    where.version = { contains: version, mode: 'insensitive' };
  }
  
  if (downloaded !== null && downloaded !== '') {
    where.downloaded = downloaded === 'true';
  }

  const [scripts, total] = await Promise.all([
    prisma.scanScript.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        asset: { select: { name: true, type: true } },
        _count: { select: { checkItems: true } },
      }
    }),
    prisma.scanScript.count({ where })
  ]);

  // Get statistics
  const assetTypeStats = await prisma.scanScript.groupBy({
    by: ['assetType'],
    _count: { id: true },
  });

  // Get check item stats per script
  const scriptIds = scripts.map(s => s.id);
  const itemStats = await prisma.scriptCheckItem.groupBy({
    by: ['scriptId', 'severity'],
    where: { scriptId: { in: scriptIds } },
    _count: { id: true },
  });

  const itemStatsMap = new Map<string, Record<string, number>>();
  itemStats.forEach((stat) => {
    if (!itemStatsMap.has(stat.scriptId)) {
      itemStatsMap.set(stat.scriptId, {});
    }
    itemStatsMap.get(stat.scriptId)![stat.severity] = stat._count.id;
  });

  const scriptsWithStats = scripts.map(s => ({
    ...s,
    itemStats: itemStatsMap.get(s.id) || {},
  }));

  return NextResponse.json({
    scripts: scriptsWithStats,
    total,
    stats: assetTypeStats,
    filters: { assetType, version, downloaded }
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { assetType, fileName, version, assetId, description } = body;

  if (!assetType || !fileName) {
    return NextResponse.json({ 
      message: '필수 항목을 모두 입력해주세요: assetType, fileName' 
    }, { status: 400 });
  }

  // Check if script with same assetType and version already exists
  if (version) {
    const existing = await prisma.scanScript.findFirst({
      where: { 
        assetType, 
        version,
        assetId: assetId || null
      }
    });
    if (existing) {
      return NextResponse.json({ 
        message: '이미 존재하는 자산 유형과 버전의 스크립트입니다.' 
      }, { status: 400 });
    }
  }

  const script = await prisma.scanScript.create({
    data: {
      userId: session.user.id,
      assetType,
      fileName,
      version: version || '1.0',
      assetId: assetId || null,
      description: description || null,
      downloaded: false,
    },
    include: {
      user: { select: { name: true, email: true } },
      asset: { select: { name: true, type: true } }
    }
  });

  return NextResponse.json({ 
    script, 
    message: '스크립트가 생성되었습니다.' 
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { scriptId, assetType, fileName, version, assetId, downloaded, description, isActive } = body;

  if (!scriptId) {
    return NextResponse.json({ message: '스크립트 ID가 필요합니다.' }, { status: 400 });
  }

  const updateData: Prisma.ScanScriptUpdateInput = {};
  
  if (assetType !== undefined) updateData.assetType = assetType;
  if (fileName !== undefined) updateData.fileName = fileName;
  if (description !== undefined) updateData.description = description;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (version !== undefined) {
    const script = await prisma.scanScript.findUnique({ where: { id: scriptId } });
    // Check if version already exists for this asset type
    const existing = await prisma.scanScript.findFirst({
      where: { 
        assetType: assetType || script?.assetType,
        version,
        id: { not: scriptId }
      }
    });
    if (existing) {
      return NextResponse.json({ 
        message: '이미 존재하는 버전입니다.' 
      }, { status: 400 });
    }
    updateData.version = version;
  }
  if (assetId !== undefined) {
    updateData.asset = assetId ? { connect: { id: assetId } } : { disconnect: true };
  }
  if (downloaded !== undefined) updateData.downloaded = downloaded;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ message: '변경할 내용이 없습니다.' }, { status: 400 });
  }

  const script = await prisma.scanScript.update({
    where: { id: scriptId },
    data: updateData,
    include: {
      user: { select: { name: true, email: true } },
      asset: { select: { name: true, type: true } }
    }
  });

  return NextResponse.json({ 
    script, 
    message: '스크립트가 수정되었습니다.' 
  });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const scriptId = searchParams.get('scriptId');

  if (!scriptId) {
    return NextResponse.json({ message: '스크립트 ID가 필요합니다.' }, { status: 400 });
  }

  // Cascade delete will handle check items
  await prisma.scanScript.delete({ where: { id: scriptId } });

  return NextResponse.json({ message: '스크립트가 삭제되었습니다.' });
}

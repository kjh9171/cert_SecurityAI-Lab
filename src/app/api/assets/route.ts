import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { checkAssetLimit } from '@/lib/plan-guard';
import { resolveWorkspace, WorkspaceError, canWrite } from '@/lib/grc/tenancy';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId') ?? undefined;

    let where: Record<string, unknown> = { userId: session.user.id };
    if (organizationId) {
      // 조직 공유 자산 조회 — 멤버십 강제 검증 (Phase 2 후속 이관)
      try {
        const workspace = await resolveWorkspace(session.user.id, { organizationId });
        where = workspace.organizationId ? { organizationId: workspace.organizationId } : where;
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return NextResponse.json({ message: error.message }, { status: 403 });
        }
        throw error;
      }
    }

    const assets = await prisma.asset.findMany({
      where,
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
      organizationId: rawOrganizationId,
    } = body;

    if (!name || !type || !address) {
      return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
    }

    // 조직 공유 자산으로 등록하려면 해당 조직 멤버십이 필요 (write 권한)
    let organizationId: string | null = null;
    if (typeof rawOrganizationId === 'string' && rawOrganizationId.trim()) {
      try {
        const workspace = await resolveWorkspace(session.user.id, { organizationId: rawOrganizationId.trim() });
        if (!canWrite(workspace)) {
          return NextResponse.json({ message: '조직 자산을 등록할 권한이 없습니다.' }, { status: 403 });
        }
        organizationId = workspace.organizationId;
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return NextResponse.json({ message: error.message }, { status: 403 });
        }
        throw error;
      }
    }

    const asset = await prisma.asset.create({
      data: {
        userId: session.user.id,
        organizationId,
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

    // 소유권/워크스페이스 판정: 조직 자산이면 MEMBER+ 역할로 수정 가능, 아니면 본인만
    const target = await prisma.asset.findUnique({
      where: { id },
      select: { id: true, userId: true, organizationId: true },
    });
    if (!target) return NextResponse.json({ message: '자산을 찾을 수 없습니다.' }, { status: 404 });

    let canEdit = target.userId === session.user.id && !target.organizationId;
    if (!canEdit && target.organizationId) {
      try {
        const workspace = await resolveWorkspace(session.user.id, { organizationId: target.organizationId });
        canEdit = canWrite(workspace);
      } catch {
        canEdit = false;
      }
    }
    if (!canEdit) return NextResponse.json({ message: '자산을 수정할 권한이 없습니다.' }, { status: 403 });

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
      where: { id },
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

import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { checkAssetLimit } from '../lib/plan-guard.js';
import { resolveWorkspace, WorkspaceError, canWrite } from '../lib/tenancy.js';
import { requireSession } from '../middleware/auth.js';

const assets = new Hono();

assets.use('*', requireSession);

// GET /api/assets
assets.get('/', async (c) => {
  const user = c.get('user');

  try {
    const organizationId = c.req.query('organizationId');

    let where: Prisma.AssetWhereInput = { userId: user.id };
    if (organizationId) {
      // 조직 공유 자산 조회 — 멤버십 강제 검증 (Phase 2 후속 이관)
      try {
        const workspace = await resolveWorkspace(user.id, { organizationId });
        where = workspace.organizationId ? { organizationId: workspace.organizationId } : where;
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return c.json({ message: error.message }, 403);
        }
        throw error;
      }
    }

    const assetList = await prisma.asset.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { diagnostics: true, reports: true, scanScripts: true },
        },
      },
    });

    return c.json({ assets: assetList });
  } catch (error) {
    console.error('[Asset GET Error]', error);
    return c.json({ message: '자산 목록을 불러오는 중 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/assets
assets.post('/', async (c) => {
  const user = c.get('user');

  try {
    const limit = await checkAssetLimit(user.id);
    if (!limit.allowed) {
      return c.json(
        {
          message: limit.reason || '자산 등록 한도를 초과했습니다.',
          code: limit.code || 'ASSET_LIMIT_REACHED',
          upgrade: true,
          used: limit.used,
          max: limit.max,
        },
        403
      );
    }

    const body = await c.req.json();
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
      return c.json({ message: '필수 항목이 누락되었습니다.' }, 400);
    }

    // 조직 공유 자산으로 등록하려면 해당 조직 멤버십이 필요 (write 권한)
    let organizationId: string | null = null;
    if (typeof rawOrganizationId === 'string' && rawOrganizationId.trim()) {
      try {
        const workspace = await resolveWorkspace(user.id, { organizationId: rawOrganizationId.trim() });
        if (!canWrite(workspace)) {
          return c.json({ message: '조직 자산을 등록할 권한이 없습니다.' }, 403);
        }
        organizationId = workspace.organizationId;
      } catch (error) {
        if (error instanceof WorkspaceError) {
          return c.json({ message: error.message }, 403);
        }
        throw error;
      }
    }

    const asset = await prisma.asset.create({
      data: {
        userId: user.id,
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

    return c.json({ asset });
  } catch (error) {
    console.error('[Asset POST Error]', error);
    return c.json({ message: '자산 저장 중 오류가 발생했습니다.' }, 500);
  }
});

// PATCH /api/assets
assets.patch('/', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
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

    if (!id) return c.json({ message: 'ID 필요' }, 400);

    // 소유권/워크스페이스 판정: 조직 자산이면 MEMBER+ 역할로 수정 가능, 아니면 본인만
    const target = await prisma.asset.findUnique({
      where: { id },
      select: { id: true, userId: true, organizationId: true },
    });
    if (!target) return c.json({ message: '자산을 찾을 수 없습니다.' }, 404);

    let canEdit = target.userId === user.id && !target.organizationId;
    if (!canEdit && target.organizationId) {
      try {
        const workspace = await resolveWorkspace(user.id, { organizationId: target.organizationId });
        canEdit = canWrite(workspace);
      } catch {
        canEdit = false;
      }
    }
    if (!canEdit) return c.json({ message: '자산을 수정할 권한이 없습니다.' }, 403);

    const updateData: Prisma.AssetUpdateInput = {};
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

    return c.json({ asset });
  } catch (error) {
    console.error('[Asset PATCH Error]', error);
    return c.json({ message: '자산 수정 중 오류가 발생했습니다.' }, 500);
  }
});

// DELETE /api/assets?id=...
assets.delete('/', async (c) => {
  const user = c.get('user');

  try {
    const id = c.req.query('id');
    if (!id) return c.json({ message: 'ID 필요' }, 400);

    await prisma.asset.delete({ where: { id, userId: user.id } });
    return c.json({ success: true });
  } catch (error) {
    console.error('[Asset DELETE Error]', error);
    return c.json({ message: '자산 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/assets/:id/counts
assets.get('/:id/counts', async (c) => {
  const user = c.get('user');

  try {
    const id = c.req.param('id');
    const asset = await prisma.asset.findFirst({
      where: { id, userId: user.id },
      include: {
        _count: {
          select: { diagnostics: true, reports: true, scanScripts: true },
        },
      },
    });

    if (!asset) {
      return c.json({ message: '자산을 찾을 수 없습니다.' }, 404);
    }

    return c.json({
      diagnostics: asset._count.diagnostics,
      reports: asset._count.reports,
      scanScripts: asset._count.scanScripts,
    });
  } catch (error) {
    console.error('[Asset Counts Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

export default assets;

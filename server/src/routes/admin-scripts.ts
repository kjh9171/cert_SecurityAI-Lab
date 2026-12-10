import { Hono, type Context } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

const adminScripts = new Hono();

adminScripts.use('*', requireSession);

function requireAdmin(c: Context): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

// GET /api/admin/scripts
adminScripts.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const assetType = c.req.query('assetType');
  const version = c.req.query('version');
  const downloaded = c.req.query('downloaded');

  const where: Prisma.ScanScriptWhereInput = {};

  if (assetType) {
    where.assetType = assetType;
  }

  if (version) {
    where.version = { contains: version, mode: 'insensitive' };
  }

  if (downloaded !== undefined && downloaded !== '') {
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

  return c.json({
    scripts: scriptsWithStats,
    total,
    stats: assetTypeStats,
    filters: { assetType, version, downloaded }
  });
});

// POST /api/admin/scripts
adminScripts.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const body = await c.req.json();
  const { assetType, fileName, version, assetId, description } = body;

  if (!assetType || !fileName) {
    return c.json({
      message: '필수 항목을 모두 입력해주세요: assetType, fileName'
    }, 400);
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
      return c.json({
        message: '이미 존재하는 자산 유형과 버전의 스크립트입니다.'
      }, 400);
    }
  }

  const script = await prisma.scanScript.create({
    data: {
      userId: guard.id,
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

  return c.json({
    script,
    message: '스크립트가 생성되었습니다.'
  });
});

// PATCH /api/admin/scripts
adminScripts.patch('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const body = await c.req.json();
  const { scriptId, assetType, fileName, version, assetId, downloaded, description, isActive } = body;

  if (!scriptId) {
    return c.json({ message: '스크립트 ID가 필요합니다.' }, 400);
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
      return c.json({
        message: '이미 존재하는 버전입니다.'
      }, 400);
    }
    updateData.version = version;
  }
  if (assetId !== undefined) {
    updateData.asset = assetId ? { connect: { id: assetId } } : { disconnect: true };
  }
  if (downloaded !== undefined) updateData.downloaded = downloaded;

  if (Object.keys(updateData).length === 0) {
    return c.json({ message: '변경할 내용이 없습니다.' }, 400);
  }

  const script = await prisma.scanScript.update({
    where: { id: scriptId },
    data: updateData,
    include: {
      user: { select: { name: true, email: true } },
      asset: { select: { name: true, type: true } }
    }
  });

  return c.json({
    script,
    message: '스크립트가 수정되었습니다.'
  });
});

// DELETE /api/admin/scripts
adminScripts.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const scriptId = c.req.query('scriptId');

  if (!scriptId) {
    return c.json({ message: '스크립트 ID가 필요합니다.' }, 400);
  }

  // Cascade delete will handle check items
  await prisma.scanScript.delete({ where: { id: scriptId } });

  return c.json({ message: '스크립트가 삭제되었습니다.' });
});

// PATCH /api/admin/scripts/items/:itemId
adminScripts.patch('/items/:itemId', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const itemId = c.req.param('itemId');

  const body = await c.req.json();
  const { category, checkName, description, command, expectedResult, severity, remediation, order, isActive } = body;

  try {
    const item = await prisma.scriptCheckItem.findUnique({ where: { id: itemId } });
    if (!item) {
      return c.json({ message: '점검 항목을 찾을 수 없습니다.' }, 404);
    }

    const updateData: Prisma.ScriptCheckItemUpdateInput = {};
    if (category !== undefined) updateData.category = category;
    if (checkName !== undefined) updateData.checkName = checkName;
    if (description !== undefined) updateData.description = description;
    if (command !== undefined) updateData.command = command;
    if (expectedResult !== undefined) updateData.expectedResult = expectedResult;
    if (severity !== undefined) updateData.severity = severity;
    if (remediation !== undefined) updateData.remediation = remediation;
    if (order !== undefined) updateData.order = order;
    if (isActive !== undefined) updateData.isActive = isActive;

    if (Object.keys(updateData).length === 0) {
      return c.json({ message: '변경할 내용이 없습니다.' }, 400);
    }

    const updated = await prisma.scriptCheckItem.update({
      where: { id: itemId },
      data: updateData,
    });

    return c.json({ item: updated, message: '점검 항목이 수정되었습니다.' });
  } catch (error) {
    console.error('[Script Item PATCH Error]', error);
    return c.json({ message: '점검 항목 수정 중 오류가 발생했습니다.' }, 500);
  }
});

// DELETE /api/admin/scripts/items/:itemId
adminScripts.delete('/items/:itemId', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const itemId = c.req.param('itemId');

  try {
    const item = await prisma.scriptCheckItem.findUnique({ where: { id: itemId } });
    if (!item) {
      return c.json({ message: '점검 항목을 찾을 수 없습니다.' }, 404);
    }

    await prisma.scriptCheckItem.delete({ where: { id: itemId } });

    return c.json({ message: '점검 항목이 삭제되었습니다.' });
  } catch (error) {
    console.error('[Script Item DELETE Error]', error);
    return c.json({ message: '점검 항목 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/admin/scripts/:id/items
adminScripts.get('/:id/items', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const id = c.req.param('id');
  const category = c.req.query('category');
  const severity = c.req.query('severity');

  const where: Prisma.ScriptCheckItemWhereInput = { scriptId: id };
  if (category) where.category = category;
  if (severity) where.severity = severity;

  try {
    const items = await prisma.scriptCheckItem.findMany({
      where,
      orderBy: [{ category: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }],
    });

    const categories = await prisma.scriptCheckItem.groupBy({
      by: ['category'],
      where: { scriptId: id },
      _count: { id: true },
    });

    return c.json({ items, categories });
  } catch (error) {
    console.error('[Script Items GET Error]', error);
    return c.json({ message: '점검 항목을 불러오는 중 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/admin/scripts/:id/items
adminScripts.post('/:id/items', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const id = c.req.param('id');

  const body = await c.req.json();
  const { category, checkName, description, command, expectedResult, severity, remediation, order } = body;

  if (!category || !checkName) {
    return c.json({ message: '필수 항목을 입력해주세요: category, checkName' }, 400);
  }

  try {
    // Verify the script exists
    const script = await prisma.scanScript.findUnique({ where: { id } });
    if (!script) {
      return c.json({ message: '스크립트를 찾을 수 없습니다.' }, 404);
    }

    const maxOrder = await prisma.scriptCheckItem.aggregate({
      where: { scriptId: id },
      _max: { order: true },
    });

    const item = await prisma.scriptCheckItem.create({
      data: {
        scriptId: id,
        category,
        checkName,
        description: description || null,
        command: command || null,
        expectedResult: expectedResult || null,
        severity: severity || 'medium',
        remediation: remediation || null,
        order: order ?? (maxOrder._max.order ?? -1) + 1,
      },
    });

    return c.json({ item, message: '점검 항목이 추가되었습니다.' });
  } catch (error) {
    console.error('[Script Items POST Error]', error);
    return c.json({ message: '점검 항목 추가 중 오류가 발생했습니다.' }, 500);
  }
});

export default adminScripts;

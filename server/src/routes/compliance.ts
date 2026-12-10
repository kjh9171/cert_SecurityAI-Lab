import { Hono, type Context } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

const compliance = new Hono();

compliance.use('*', requireSession);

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

// GET /api/compliance/stats
compliance.get('/stats', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    // Get statistics by domain
    const domainStats = await prisma.iSMSControl.groupBy({
      by: ['domain'],
      _count: { id: true },
    });

    // Get statistics by area for each domain
    const areaStats = await prisma.iSMSControl.groupBy({
      by: ['domain', 'area'],
      _count: { id: true },
    });

    // Total count
    const totalCount = await prisma.iSMSControl.count();

    return c.json({
      domainStats,
      areaStats,
      totalCount,
    });
  } catch {
    return c.json({
      message: '통계 정보를 가져오는 중 오류가 발생했습니다.',
    }, 500);
  }
});

// POST /api/compliance/bulk-delete
compliance.post('/bulk-delete', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const body = await c.req.json();
  const { ids } = body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return c.json({
      message: '삭제할 항목 ID 목록이 필요합니다.',
    }, 400);
  }

  try {
    // Delete multiple compliance items
    const deletedCount = await prisma.iSMSControl.deleteMany({
      where: { id: { in: ids } },
    });

    return c.json({
      message: `${deletedCount.count}개의 통제항목이 삭제되었습니다.`,
      deletedCount: deletedCount.count,
    });
  } catch {
    return c.json({
      message: '대량 삭제 중 오류가 발생했습니다.',
    }, 500);
  }
});

// GET /api/compliance
compliance.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const domain = c.req.query('domain');
  const area = c.req.query('area');
  const search = c.req.query('search');
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '50');
  const offset = (page - 1) * limit;

  const where: Prisma.ISMSControlWhereInput = {};

  if (domain) {
    where.domain = { contains: domain, mode: 'insensitive' };
  }

  if (area) {
    where.area = { contains: area, mode: 'insensitive' };
  }

  if (search) {
    where.OR = [
      { code: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { objective: { contains: search, mode: 'insensitive' } },
      { requirement: { contains: search, mode: 'insensitive' } },
      { keyChecks: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.iSMSControl.findMany({
      where,
      orderBy: { order: 'asc' },
      skip: offset,
      take: limit,
      select: {
        id: true,
        code: true,
        domain: true,
        area: true,
        title: true,
        objective: true,
        description: true,
        requirement: true,
        keyChecks: true,
        order: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.iSMSControl.count({ where }),
  ]);

  return c.json({
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// POST /api/compliance
compliance.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const body = await c.req.json();
  const { code, domain, area, title, objective, description, requirement, keyChecks, order } = body;

  if (!code || !domain || !area || !title) {
    return c.json({
      message: '필수 항목을 모두 입력해주세요: code, domain, area, title',
    }, 400);
  }

  // Check if code already exists
  const existing = await prisma.iSMSControl.findUnique({ where: { code } });
  if (existing) {
    return c.json({
      message: '이미 존재하는 통제항목 코드입니다.',
    }, 400);
  }

  const item = await prisma.iSMSControl.create({
    data: {
      code,
      domain,
      area,
      title,
      objective: objective || null,
      description: description || null,
      requirement: requirement || null,
      keyChecks: keyChecks || null,
      order: order || 0,
    },
  });

  return c.json({ item, message: '통제항목이 생성되었습니다.' });
});

// PATCH /api/compliance
compliance.patch('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const body = await c.req.json();
  const { id, code, domain, area, title, objective, description, requirement, keyChecks, order } = body;

  if (!id) {
    return c.json({ message: 'ID가 필요합니다.' }, 400);
  }

  const updateData: Prisma.ISMSControlUpdateInput = {};

  if (code !== undefined) {
    const existing = await prisma.iSMSControl.findFirst({
      where: { code, id: { not: id } },
    });
    if (existing) {
      return c.json({
        message: '이미 존재하는 통제항목 코드입니다.',
      }, 400);
    }
    updateData.code = code;
  }

  if (domain !== undefined) updateData.domain = domain;
  if (area !== undefined) updateData.area = area;
  if (title !== undefined) updateData.title = title;
  if (objective !== undefined) updateData.objective = objective;
  if (description !== undefined) updateData.description = description;
  if (requirement !== undefined) updateData.requirement = requirement;
  if (keyChecks !== undefined) updateData.keyChecks = keyChecks;
  if (order !== undefined) updateData.order = order;

  if (Object.keys(updateData).length === 0) {
    return c.json({ message: '변경할 내용이 없습니다.' }, 400);
  }

  const item = await prisma.iSMSControl.update({
    where: { id },
    data: updateData,
  });

  return c.json({ item, message: '통제항목이 수정되었습니다.' });
});

// DELETE /api/compliance?id=...
compliance.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const id = c.req.query('id');

  if (!id) {
    return c.json({ message: 'ID가 필요합니다.' }, 400);
  }

  // Soft delete - mark as archived (add archived field later)
  // For now, just delete the item
  await prisma.iSMSControl.delete({ where: { id } });

  return c.json({ message: '통제항목이 삭제되었습니다.' });
});

export default compliance;

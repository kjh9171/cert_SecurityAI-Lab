import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';

const isms = new Hono();

isms.use('*', requireSession);

// GET /api/isms/controls
isms.get('/controls', async (c) => {
  const user = c.get('user');
  if (!user) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }

  try {
    const format = c.req.query('format') || 'tree';

    const controls = await prisma.iSMSControl.findMany({
      orderBy: { order: 'asc' },
    });

    // Flat format
    if (format === 'flat') {
      return c.json({ controls });
    }

    // Tree format: domain > area > items
    const treeMap = new Map<string, Map<string, typeof controls>>();
    for (const control of controls) {
      if (!treeMap.has(control.domain)) treeMap.set(control.domain, new Map());
      const areaMap = treeMap.get(control.domain)!;
      if (!areaMap.has(control.area)) areaMap.set(control.area, []);
      areaMap.get(control.area)!.push(control);
    }

    const tree = Array.from(treeMap.entries()).map(([domain, areas]) => ({
      domain,
      areas: Array.from(areas.entries()).map(([area, items]) => ({
        area,
        items: items.map(({ code, title, objective, description, requirement, keyChecks, order }) => ({
          code, title, objective, description, requirement, keyChecks, order,
        })),
      })),
    }));

    return c.json({ controls, tree });
  } catch (error) {
    console.error('[ISMS Controls Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

export default isms;

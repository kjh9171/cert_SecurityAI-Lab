import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { generateNetworkTopology, type RegisteredAssetSummary } from '../lib/ai.js';
import { requireSession } from '../middleware/auth.js';
import { resolveUserOrgIds } from '../lib/tenancy.js';

const networkDiagram = new Hono();

networkDiagram.use('*', requireSession);

networkDiagram.get('/', async (c) => {
  try {
    const user = c.get('user');
    const id = c.req.query('id');

    if (id) {
      const topology = await prisma.networkTopology.findUnique({
        where: { id, userId: user.id },
      });
      if (!topology) {
        return c.json({ message: '구성도를 찾을 수 없습니다.' }, 404);
      }
      return c.json({ topology });
    }

    const topologies = await prisma.networkTopology.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });

    return c.json({ topologies });
  } catch (error) {
    console.error('[NetworkDiagram GET Error]', error);
    return c.json({ message: '구성도 조회 중 오류가 발생했습니다.' }, 500);
  }
});

networkDiagram.post('/', async (c) => {
  try {
    const user = c.get('user');
    const body = await c.req.json();
    const { id, name, description, prompt, diagramData, assetIds, generatedByAI } = body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return c.json({ message: '구성도 이름은 필수입니다.' }, 400);
    }
    if (!diagramData || typeof diagramData !== 'object') {
      return c.json({ message: '구성도 데이터가 올바르지 않습니다.' }, 400);
    }

    if (id) {
      const existing = await prisma.networkTopology.findUnique({
        where: { id, userId: user.id },
      });
      if (!existing) {
        return c.json({ message: '수정 권한이 없거나 구성도가 존재하지 않습니다.' }, 404);
      }
      const updated = await prisma.networkTopology.update({
        where: { id },
        data: {
          name: name.trim(),
          description: description || null,
          prompt: prompt || null,
          diagramData,
          assetIds: Array.isArray(assetIds) ? assetIds : [],
          generatedByAI: generatedByAI ?? existing.generatedByAI,
        },
      });
      return c.json({ topology: updated });
    }

    const created = await prisma.networkTopology.create({
      data: {
        userId: user.id,
        name: name.trim(),
        description: description || null,
        prompt: prompt || null,
        diagramData,
        assetIds: Array.isArray(assetIds) ? assetIds : [],
        generatedByAI: generatedByAI ?? true,
      },
    });

    return c.json({ topology: created });
  } catch (error) {
    console.error('[NetworkDiagram POST Error]', error);
    return c.json({ message: '구성도 저장 중 오류가 발생했습니다.' }, 500);
  }
});

networkDiagram.delete('/', async (c) => {
  try {
    const user = c.get('user');
    const id = c.req.query('id');
    if (!id) {
      return c.json({ message: 'ID가 필요합니다.' }, 400);
    }

    const existing = await prisma.networkTopology.findUnique({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return c.json({ message: '삭제 권한이 없거나 구성도가 존재하지 않습니다.' }, 404);
    }

    await prisma.networkTopology.delete({ where: { id } });
    return c.json({ success: true });
  } catch (error) {
    console.error('[NetworkDiagram DELETE Error]', error);
    return c.json({ message: '구성도 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

networkDiagram.post('/generate', async (c) => {
  try {
    const user = c.get('user');
    const body = await c.req.json().catch(() => ({}));
    const prompt: string = (body?.prompt || '').toString().trim();

    if (!prompt) {
      return c.json({ message: '프롬프트를 입력해주세요.' }, 400);
    }

    if (prompt.length > 4000) {
      return c.json({ message: '프롬프트는 4000자 이하로 입력해주세요.' }, 400);
    }

    const orgIds = await resolveUserOrgIds(user.id); // 소속 조직의 공유 자산도 구성도에 포함
    const assets = await prisma.asset.findMany({
      where: { OR: [{ userId: user.id, organizationId: null }, ...(orgIds.length ? [{ organizationId: { in: orgIds } }] : [])] },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        name: true,
        type: true,
        address: true,
        ipAddresses: true,
        networkZone: true,
        status: true,
        os: true,
      },
    });

    const assetSummary: RegisteredAssetSummary[] = assets.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      address: a.address,
      ipAddresses: a.ipAddresses || [],
      networkZone: a.networkZone,
      status: a.status,
      os: a.os,
    }));

    const result = await generateNetworkTopology({ prompt, assets: assetSummary });

    return c.json({
      ...result,
      assetCount: assets.length,
    });
  } catch (error) {
    console.error('[Network Diagram Generate Error]', error);
    return c.json(
      { message: error instanceof Error ? error.message : 'AI 네트워크 구성도 생성 중 오류가 발생했습니다.' },
      500,
    );
  }
});

export default networkDiagram;

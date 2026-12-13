// 에이전트용 API 키 발급·조회·폐기 라우트. 원본 키는 발급 응답에만 포함한다.
import { Hono } from 'hono';
import { z } from 'zod'; // 요청 본문 검증
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import { AGENT_KEY_PREFIX, AGENT_KEY_TTL_DAYS, generateAgentKey } from '../lib/agent-api-key.js';

const agentKeys = new Hono();

agentKeys.use('*', requireSession); // 모든 키는 로그인한 사용자만 관리

const createSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});

function publicKey(record: {
  id: string;
  name: string;
  prefix: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  revokedAt: Date | null;
}) {
  return {
    id: record.id,
    name: record.name,
    prefix: record.prefix,
    createdAt: record.createdAt.toISOString(),
    lastUsedAt: record.lastUsedAt?.toISOString() ?? null,
    expiresAt: record.expiresAt?.toISOString() ?? null,
    revokedAt: record.revokedAt?.toISOString() ?? null,
    active: !record.revokedAt && (!record.expiresAt || record.expiresAt > new Date()),
  };
} // 원본 키·해시를 절대 반환하지 않는다

agentKeys.get('/', async (c) => {
  const userId = c.get('user').id; // 본인 키만
  const records = await prisma.agentApiKey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
  return c.json({ keys: records.map(publicKey) });
});

agentKeys.post('/', async (c) => {
  const userId = c.get('user').id;
  const parsed = createSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ message: '키 이름 또는 유효기간이 올바르지 않습니다.' }, 400);

  const { rawKey, prefix, hash } = generateAgentKey(); // 원본은 이 응답에서만 노출
  const days = parsed.data.expiresInDays ?? AGENT_KEY_TTL_DAYS;
  const record = await prisma.agentApiKey.create({
    data: {
      name: parsed.data.name ?? '기본 키',
      prefix,
      hash, // 원본은 저장하지 않는다
      userId,
      expiresAt: new Date(Date.now() + days * 86_400_000),
    },
  });

  return c.json({
    key: rawKey, // 1회 표시 — 재조회 불가
    warning: '이 키는 지금만 표시됩니다. 안전한 곳에 보관하세요.',
    item: publicKey(record),
  });
});

agentKeys.delete('/:id', async (c) => {
  const userId = c.get('user').id;
  const result = await prisma.agentApiKey.updateMany({
    where: { id: c.req.param('id'), userId, revokedAt: null }, // 본인 키만, 이미 폐기된 건 무시
    data: { revokedAt: new Date() }, // 삭제하지 않고 폐기 이력 보존
  });
  if (result.count === 0) return c.json({ message: '폐기할 수 있는 키가 없습니다.' }, 404);
  return c.json({ ok: true, message: '키를 폐기했습니다.' });
});

agentKeys.get('/prefix', (c) => c.json({ prefix: AGENT_KEY_PREFIX })); // 화면 안내용

export default agentKeys;

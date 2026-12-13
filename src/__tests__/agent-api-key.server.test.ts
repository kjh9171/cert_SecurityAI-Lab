/**
 * @jest-environment node
 */
// 에이전트 키가 해시로만 저장되고, 폐기·만료 키가 거부되는지 검증(DB는 모의 객체)
const mockDb = { agentApiKey: { findUnique: jest.fn(), update: jest.fn(), create: jest.fn(), findMany: jest.fn(), updateMany: jest.fn() } };
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb }));

async function load() {
  return import('../../server/src/lib/agent-api-key'); // 팩토리 호이스팅을 피해 런타임에 로드
}

beforeEach(() => {
  jest.clearAllMocks();
});

it('원본 키와 해시가 다르고 해시가 결정적이다', async () => {
  const { generateAgentKey, hashAgentKey } = await load();
  const { rawKey, prefix, hash } = generateAgentKey();
  expect(rawKey).toMatch(/^cslab_[0-9a-f]{64}$/);
  expect(prefix).toBe(rawKey.slice(0, 14));
  expect(hash).toBe(hashAgentKey(rawKey));
  expect(hash).not.toContain(rawKey);
});

it('유효한 키는 소유자 ID를 반환하고 사용 시각을 갱신한다', async () => {
  const { generateAgentKey, resolveAgentKey } = await load();
  const { rawKey, hash } = generateAgentKey();
  mockDb.agentApiKey.findUnique.mockResolvedValue({ id: 'k1', hash, userId: 'u1', revokedAt: null, expiresAt: null });
  expect(await resolveAgentKey(rawKey)).toBe('u1');
  expect(mockDb.agentApiKey.update).toHaveBeenCalledWith({ where: { id: 'k1' }, data: { lastUsedAt: expect.any(Date) } });
});

it('폐기·만료·비정상 접두부 키는 거부한다', async () => {
  const { generateAgentKey, resolveAgentKey } = await load();
  const { rawKey, hash } = generateAgentKey();
  mockDb.agentApiKey.findUnique.mockResolvedValue({ id: 'k1', hash, userId: 'u1', revokedAt: new Date(), expiresAt: null });
  expect(await resolveAgentKey(rawKey)).toBeNull();
  mockDb.agentApiKey.findUnique.mockResolvedValue({ id: 'k1', hash, userId: 'u1', revokedAt: null, expiresAt: new Date(0) });
  expect(await resolveAgentKey(rawKey)).toBeNull();
  expect(await resolveAgentKey('other_prefix')).toBeNull();
  expect(mockDb.agentApiKey.findUnique).toHaveBeenCalledTimes(2);
});

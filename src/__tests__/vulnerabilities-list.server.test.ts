/**
 * @jest-environment node
 */
// GET /api/vulnerabilities — 본인+소속 조직 스캔 취약점 목록 검증(DB는 모의 객체)
const mockDb = {
  scanUpload: { findMany: jest.fn() },
  vulnerability: { findMany: jest.fn() },
  organizationMember: { findMany: jest.fn() },
  organization: { findMany: jest.fn() },
};
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb }));
jest.mock('../../server/src/middleware/auth', () => ({
  requireSession: async (c: any, next: any) => { c.set('user', mockUser); await next(); },
}));

let mockUser = { id: 'u1', role: 'USER', plan: 'PRO' };

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { id: 'u1', role: 'USER', plan: 'PRO' };
  mockDb.organizationMember.findMany.mockResolvedValue([{ organizationId: 'org1' }]);
  mockDb.organization.findMany.mockResolvedValue([]);
  mockDb.scanUpload.findMany.mockResolvedValue([{ id: 's1' }, { id: 's2' }]);
  mockDb.vulnerability.findMany.mockResolvedValue([{ id: 'v1', scanUploadId: 's1', title: '[U-01] t', severity: 'HIGH' }]);
});

it('본인 스캔과 소속 조직 스캔의 취약점을 반환한다', async () => {
  const { default: vulnerabilities } = await import('../../server/src/routes/vulnerabilities');
  const res = await vulnerabilities.request('/');
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.vulnerabilities).toHaveLength(1);
  expect(mockDb.scanUpload.findMany).toHaveBeenCalledWith({
    where: { OR: [{ userId: 'u1' }, { organizationId: { in: ['org1'] } }] },
    select: { id: true },
  });
  expect(mockDb.vulnerability.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { scanUploadId: { in: ['s1', 's2'] } } }),
  );
});

it('스캔이 없으면 빈 목록을 반환한다', async () => {
  mockDb.scanUpload.findMany.mockResolvedValue([]);
  const { default: vulnerabilities } = await import('../../server/src/routes/vulnerabilities');
  const res = await vulnerabilities.request('/');
  const data = await res.json();
  expect(data.vulnerabilities).toEqual([]);
  expect(mockDb.vulnerability.findMany).not.toHaveBeenCalled();
});

it('FREE 플랜은 거부한다', async () => {
  mockUser = { id: 'u1', role: 'USER', plan: 'FREE' };
  const { default: vulnerabilities } = await import('../../server/src/routes/vulnerabilities');
  const res = await vulnerabilities.request('/');
  expect(res.status).toBe(403);
});

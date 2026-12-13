/**
 * @jest-environment node
 */
// 기준 버전 관리 API(GET /versions, version 필터, /diff 비교) 검증(DB는 모의 객체)
const mockDb = { iSMSControl: { findMany: jest.fn(), count: jest.fn(), groupBy: jest.fn() } };
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb }));
jest.mock('../../server/src/middleware/auth', () => ({ requireSession: async (c: any, next: any) => { c.set('user', { id: 'u1', role: 'ADMIN', plan: 'FREE' }); await next(); } }));

beforeEach(() => {
  jest.clearAllMocks();
  mockDb.iSMSControl.groupBy.mockResolvedValue([{ standardVersion: '2026', _count: { _all: 2 }, _min: { effectiveFrom: null } }]);
  mockDb.iSMSControl.findMany.mockResolvedValue([]);
  mockDb.iSMSControl.count.mockResolvedValue({ total: 0 });
});

it('버전 목록을 반환한다', async () => {
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const res = await compliance.request('/versions');
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.versions).toEqual([{ version: '2026', count: 2, effectiveFrom: null }]);
});

it('version 쿼리로 항목을 필터한다', async () => {
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const res = await compliance.request('/?version=2026');
  expect(res.status).toBe(200);
  expect(mockDb.iSMSControl.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { standardVersion: '2026' } }));
});

it('버전 간 추가·삭제·변경을 비교한다', async () => {
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const fromRow = { code: 'A-01', title: 't1', requirement: null, keyChecks: null };
  const toRow = { code: 'A-01', title: 't2', requirement: null, keyChecks: null };
  const addedRow = { code: 'A-02', title: 't2', requirement: null, keyChecks: null };
  mockDb.iSMSControl.findMany
    .mockResolvedValueOnce([fromRow])
    .mockResolvedValueOnce([toRow, addedRow]);
  const res = await compliance.request('/diff?from=2026&to=2027');
  const data = await res.json();
  expect(data.added).toEqual([{ code: 'A-02', title: 't2' }]);
  expect(data.changed).toEqual([{ code: 'A-01', title: 't2' }]);
  expect(data.removed).toEqual([]);
});

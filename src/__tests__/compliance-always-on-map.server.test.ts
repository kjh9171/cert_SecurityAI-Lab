/**
 * @jest-environment node
 */
// 상시 점검(F-506) + 통제항목 자동 매핑 API 검증(DB는 모의 객체)
const mockDb = {
  iSMSControl: { findMany: jest.fn(), count: jest.fn(), groupBy: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), findFirst: jest.fn() },
  vulnISMSMapping: { findMany: jest.fn() },
};
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb }));
jest.mock('../../server/src/middleware/auth', () => ({ requireSession: async (c: any, next: any) => { c.set('user', { id: 'u1', role: 'ADMIN', plan: 'FREE' }); await next(); } }));

beforeEach(() => {
  jest.clearAllMocks();
  mockDb.iSMSControl.findMany.mockResolvedValue([]);
  mockDb.iSMSControl.count.mockResolvedValue({ total: 0 });
  mockDb.vulnISMSMapping.findMany.mockResolvedValue([
    { vulnType: 'SSH 원격 접속', checkId: 'U-05', controlId: '2.2.3', impactLevel: 'HIGH' },
    { vulnType: '패스워드', checkId: 'U-01', controlId: '2.2.2', impactLevel: 'CRITICAL' },
  ]);
});

const post = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const patch = (body: unknown) => ({ method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

it('alwaysOn=true 쿼리는 상시 점검 대상만 필터한다', async () => {
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const res = await compliance.request('/?alwaysOn=true');
  expect(res.status).toBe(200);
  expect(mockDb.iSMSControl.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isAlwaysOn: true } }));
});

it('GET /always-on 은 상시 점검 목록과 건수를 반환한다', async () => {
  mockDb.iSMSControl.findMany.mockResolvedValue([{ id: 'c1', code: '2.5.1', isAlwaysOn: true }]);
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const res = await compliance.request('/always-on');
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.count).toBe(1);
  expect(mockDb.iSMSControl.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isAlwaysOn: true } }));
});

it('생성·수정 시 isAlwaysOn을 저장한다', async () => {
  mockDb.iSMSControl.findUnique.mockResolvedValue(null);
  mockDb.iSMSControl.create.mockResolvedValue({ id: 'c1', code: 'A-01', isAlwaysOn: true });
  mockDb.iSMSControl.update.mockResolvedValue({ id: 'c1', isAlwaysOn: false });
  const { default: compliance } = await import('../../server/src/routes/compliance');

  const created = await compliance.request('/', post({ code: 'A-01', domain: '2.보호대책', area: '접근통제', title: '원격접근', isAlwaysOn: true }));
  expect(created.status).toBe(200);
  expect(mockDb.iSMSControl.create.mock.calls[0][0].data.isAlwaysOn).toBe(true);

  const updated = await compliance.request('/', patch({ id: 'c1', isAlwaysOn: false }));
  expect(updated.status).toBe(200);
  expect(mockDb.iSMSControl.update.mock.calls[0][0].data.isAlwaysOn).toBe(false);
});

it('auto-map 은 코드 정확 일치로 통제항목을 찾는다', async () => {
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const res = await compliance.request('/auto-map', post({
    findings: [
      { title: '[U-05] SSH 원격 접속 허용' },
      { code: 'U-99', title: '알 수 없는 항목' },
      { title: '패스워드 정책 미흡', description: '비밀번호 만료 없음' },
    ],
  }));
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.results[0].controlCodes).toEqual(['2.2.3']);
  expect(data.results[1].controlCodes).toEqual([]);
  // 키워드 폴백: vulnType '패스워드' 포함
  expect(data.results[2].controlCodes).toContain('2.2.2');
  expect(data.matched).toBe(2);
  expect(data.total).toBe(3);
});

it('auto-map 은 findings가 없으면 거부한다', async () => {
  const { default: compliance } = await import('../../server/src/routes/compliance');
  const res = await compliance.request('/auto-map', post({ findings: [] }));
  expect(res.status).toBe(400);
});

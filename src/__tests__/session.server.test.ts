/**
 * @jest-environment node
 */
// 인증 미들웨어와 서버 진입점의 보안 동작 검증(DB는 모의 객체)
const mockDb = { user: { findUnique: jest.fn(), update: jest.fn() }, subscription: { findFirst: jest.fn() } }; // 필요한 모델만
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb })); // DB 대체
jest.mock('../../server/src/lib/nextauth-bridge', () => ({ readNextAuthSession: async () => ({ user: { id: 'u1', role: 'ADMIN', plan: 'PRO' } }) })); // 옛 토큰 상황 재현
jest.mock('../../server/src/lib/session', () => ({ SESSION_COOKIE: 's', verifySession: async () => null, toSessionUser: () => null })); // 신규 쿠키 없음

async function run() { // 보호 경로 1회 호출
  const { Hono } = await import('hono'); // 라우터
  const { requireSession } = await import('../../server/src/middleware/auth'); // 실제 미들웨어
  const app = new Hono(); // 시험용 앱
  app.get('/', requireSession, (c) => c.json(c.get('user'))); // 사용자 반환
  return app.request('/'); // 호출
} // 호출 끝

beforeEach(() => jest.clearAllMocks()); // 격리

it('정지 계정은 토큰이 유효해도 즉시 차단한다', async () => { // 정지 반영
  mockDb.user.findUnique.mockResolvedValue({ status: 'SUSPENDED', role: 'USER', plan: 'FREE' }); // 정지 상태
  expect((await run()).status).toBe(401); // 차단
}); // 끝
it('토큰의 옛 권한 대신 DB의 현재 권한을 쓴다', async () => { // 권한 회수
  mockDb.user.findUnique.mockResolvedValue({ status: 'ACTIVE', role: 'USER', plan: 'FREE' }); // 회수됨
  expect(await (await run()).json()).toMatchObject({ role: 'USER', plan: 'FREE' }); // 최신값
}); // 끝
it('계좌이체 이용기간이 지나면 Free로 전환한다', async () => { // 만료
  mockDb.user.findUnique.mockResolvedValue({ status: 'ACTIVE', role: 'USER', plan: 'PRO' }); // 유료 상태
  mockDb.subscription.findFirst.mockResolvedValue({ paymentId: 'BANK:AA:kim', expiresAt: new Date(0) }); // 만료
  expect(await (await run()).json()).toMatchObject({ plan: 'FREE' }); // 전환
  expect(mockDb.user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { plan: 'FREE' } }); // 저장
}); // 끝

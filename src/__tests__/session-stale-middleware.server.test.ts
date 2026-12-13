/**
 * @jest-environment node
 */
// 비밀번호가 바뀐 토큰이 보호 경로에서 거부되는지 검증(DB는 모의 객체)
process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-secret-for-session';

const mockDb = { user: { findUnique: jest.fn(), update: jest.fn() }, subscription: { findFirst: jest.fn() } };
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb })); // DB 대체
jest.mock('../../server/src/lib/nextauth-bridge', () => ({ readNextAuthSession: async () => null })); // 옛 세션 없음
jest.mock('../../server/src/lib/session', () => {
  const actual = jest.requireActual('../../server/src/lib/session'); // 실제 지문 함수 사용
  return {
    ...actual,
    verifySession: jest.fn(async () => ({
      id: 'u1',
      email: 'user@example.com',
      name: '사용자',
      role: 'USER',
      plan: 'FREE',
      emailVerified: null,
      mustChangePassword: false,
      isSecurityOfficer: false,
      canInitiateIsmsReview: false,
      iat: 0,
      exp: 4102444800,
      pwd: actual.passwordVersion('old-bcrypt-hash'), // 발급 시점 비밀번호
    })),
  };
});

async function run() {
  const { Hono } = await import('hono');
  const { requireSession } = await import('../../server/src/middleware/auth');
  const app = new Hono();
  app.get('/', requireSession, (c) => c.json(c.get('user')));
  return app.request('/', { headers: { cookie: 'certlab_session=token' } });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDb.user.findUnique.mockResolvedValue({ status: 'ACTIVE', role: 'USER', plan: 'FREE', password: 'new-bcrypt-hash' });
});

it('비밀번호가 바뀐 기존 토큰은 401로 거부한다', async () => {
  const response = await run();
  expect(response.status).toBe(401);
  expect((await response.json()).message).toContain('비밀번호');
});

it('비밀번호가 그대로면 기존 토큰도 계속 사용할 수 있다', async () => {
  mockDb.user.findUnique.mockResolvedValue({ status: 'ACTIVE', role: 'USER', plan: 'FREE', password: 'old-bcrypt-hash' });
  expect((await run()).status).toBe(200);
});

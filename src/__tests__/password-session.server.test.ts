/**
 * @jest-environment node
 */
// 비밀번호 변경 시 세션 토큰을 폐기하는 지문 로직 검증(DB 없이 순수 함수만)
process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-secret-for-session'; // 테스트용 서명 키

const sessionUser = {
  id: 'u1',
  email: 'user@example.com',
  name: '사용자',
  role: 'USER' as const,
  plan: 'FREE' as const,
  emailVerified: null,
  mustChangePassword: false,
  isSecurityOfficer: false,
  canInitiateIsmsReview: false,
}; // 공통 사용자

describe('비밀번호 지문 세션 폐기', () => {
  it('같은 해시에는 같은 지문, 다른 해시에는 다른 지문을 만든다', async () => {
    const { passwordVersion } = await import('../../server/src/lib/session');
    const before = passwordVersion('old-bcrypt-hash');
    expect(before).toBe(passwordVersion('old-bcrypt-hash'));
    expect(before).not.toBe(passwordVersion('new-bcrypt-hash'));
    expect(passwordVersion(null)).toBeNull(); // 소셜 계정
  });

  it('토큰 지문은 클레임에만 있고 응답 사용자에는 노출되지 않는다', async () => {
    const { signSession, verifySession, toSessionUser, passwordVersion } = await import('../../server/src/lib/session');
    const token = await signSession(sessionUser, 'old-bcrypt-hash');
    const claims = await verifySession(token);
    expect(claims?.pwd).toBe(passwordVersion('old-bcrypt-hash'));
    expect(toSessionUser(claims!)).not.toHaveProperty('pwd');
  });

  it('비밀번호가 바뀌면 기존 토큰이 만료 대상이 된다', async () => {
    const { signSession, verifySession, isPasswordStale } = await import('../../server/src/lib/session');
    const token = await signSession(sessionUser, 'old-bcrypt-hash');
    const claims = (await verifySession(token))!;
    expect(isPasswordStale(claims, 'old-bcrypt-hash')).toBe(false);
    expect(isPasswordStale(claims, 'new-bcrypt-hash')).toBe(true);
    expect(isPasswordStale({ ...claims, pwd: undefined }, 'new-bcrypt-hash')).toBe(false); // 구 토큰
    expect(isPasswordStale(claims, null)).toBe(false); // 비밀번호 없는 계정
  });
});

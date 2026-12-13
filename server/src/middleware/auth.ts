// 세션 인증: 토큰 서명뿐 아니라 DB의 현재 상태를 확인해 정지·권한 회수가 즉시 반영되게 한다
import { createMiddleware } from 'hono/factory'; // Hono 미들웨어 생성기
import { getCookie } from 'hono/cookie'; // 쿠키 읽기
import { readNextAuthSession } from '../lib/nextauth-bridge.js'; // 전환기 NextAuth 세션 지원
import { prisma } from '../lib/prisma.js'; // 현재 계정 상태 조회
import { BANK_PREFIX } from '../lib/bank-transfer.js'; // 계좌이체 만료 판정
import { resolveAgentKey } from '../lib/agent-api-key.js'; // 외부 스캐너용 Bearer 키 확인
import { SESSION_COOKIE, isPasswordStale, toSessionUser, verifySession, type SessionUser } from '../lib/session.js'; // 세션 토큰 처리

declare module 'hono' { // 컨텍스트 타입 확장
  interface ContextVariableMap { // 요청 단위 변수
    user: SessionUser; // 인증된 사용자
  } // 변수 끝
} // 확장 끝

async function expireBankPlan(userId: string): Promise<boolean> { // 계좌이체 이용기간이 끝났는지 확인하고 Free로 전환
  const latest = await prisma.subscription.findFirst({ where: { userId, paymentStatus: 'completed' }, orderBy: { startedAt: 'desc' }, select: { paymentId: true, expiresAt: true } }); // 가장 최근 완료 결제
  if (!latest?.paymentId?.startsWith(BANK_PREFIX) || !latest.expiresAt || latest.expiresAt > new Date()) return false; // PayPal·관리자 부여 플랜은 건드리지 않는다
  await prisma.user.update({ where: { id: userId }, data: { plan: 'FREE' } }); // 만료 처리
  return true; // 만료됨
} // 만료 확인 끝

export const requireSession = createMiddleware(async (c, next) => { // 로그인 필수 미들웨어
  const token = getCookie(c, SESSION_COOKIE); // 신규 세션 쿠키
  const claims = token ? await verifySession(token) : null; // 서명·만료 검증
  let claimed = claims ? toSessionUser(claims) : (await readNextAuthSession(c))?.user; // 없으면 기존 세션 해석
  if (!claimed) {
    // 쿠키 세션이 없으면 외부 스캐너의 Bearer 에이전트 키를 확인한다.
    const authHeader = c.req.header('authorization') ?? '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      const agentUserId = await resolveAgentKey(authHeader.slice(7).trim());
      if (agentUserId) {
        const agentUser = await prisma.user.findUnique({
          where: { id: agentUserId },
          select: { email: true, name: true, role: true, plan: true, emailVerified: true, mustChangePassword: true, isSecurityOfficer: true, can_initiate_isms_review: true },
        });
        if (agentUser) {
          claimed = {
            id: agentUserId,
            email: agentUser.email,
            name: agentUser.name,
            role: agentUser.role,
            plan: agentUser.plan,
            emailVerified: agentUser.emailVerified?.toISOString() ?? null,
            mustChangePassword: agentUser.mustChangePassword,
            isSecurityOfficer: agentUser.isSecurityOfficer,
            canInitiateIsmsReview: agentUser.can_initiate_isms_review,
          };
        }
      }
    }
  }
  if (!claimed) return c.json({ message: '인증이 필요합니다.' }, 401); // 비로그인
  const current = await prisma.user.findUnique({ where: { id: claimed.id }, select: { status: true, role: true, plan: true, password: true } }); // 현재 DB 상태
  if (!current || current.status === 'SUSPENDED') return c.json({ message: '사용할 수 없는 계정입니다.' }, 401); // 삭제·정지 즉시 차단
  if (claims && isPasswordStale(claims, current.password)) return c.json({ message: '비밀번호가 변경되어 다시 로그인해주세요.' }, 401); // 비밀번호 변경 시 기존 토큰 폐기
  const expired = current.plan === 'PRO' && (await expireBankPlan(claimed.id)); // 유료 사용자만 만료 확인
  c.set('user', { ...claimed, role: current.role, plan: expired ? 'FREE' : current.plan }); // 토큰의 옛 역할·플랜 대신 최신값 사용
  await next(); // 다음 처리
}); // 미들웨어 끝

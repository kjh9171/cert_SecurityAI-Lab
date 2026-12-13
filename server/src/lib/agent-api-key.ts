// 에이전트용 API 키: 원본은 발급 시 1회만 반환하고 DB에는 sha256 해시만 저장한다.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'; // 해시·난수· constant-time 비교
import { prisma } from './prisma.js'; // 키 조회용 DB

export const AGENT_KEY_PREFIX = 'cslab_'; // 키 식별 접두부
export const AGENT_KEY_TTL_DAYS = 90; // 기본 유효기간

/** 원본 키를 해시화한다. DB에는 이 값만 저장한다. */
export function hashAgentKey(rawKey: string): string {
  return createHash('sha256').update(rawKey).digest('hex');
}

/** 새 키를 생성한다. 반환값은 호출 시 한 번만 사용자에게 보여준다. */
export function generateAgentKey(): { rawKey: string; prefix: string; hash: string } {
  const rawKey = AGENT_KEY_PREFIX + randomBytes(32).toString('hex'); // 64자 난수
  return { rawKey, prefix: rawKey.slice(0, 14), hash: hashAgentKey(rawKey) };
}

/** Bearer 토큰을 검증해 소유자 ID를 반환한다. 폐기·만료 키는 거부한다. */
export async function resolveAgentKey(rawKey: string): Promise<string | null> {
  if (!rawKey.startsWith(AGENT_KEY_PREFIX)) return null;
  const hash = hashAgentKey(rawKey);
  const record = await prisma.agentApiKey.findUnique({ where: { hash } }); // 해시로만 조회
  if (!record || record.revokedAt || (record.expiresAt && record.expiresAt <= new Date())) return null;
  const expected = Buffer.from(record.hash, 'hex'); // 저장된 해시
  const actual = Buffer.from(hash, 'hex'); // 요청 해시
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null; // 타이밍 공격 방지
  await prisma.agentApiKey.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } }); // 사용 시각 갱신
  return record.userId;
}

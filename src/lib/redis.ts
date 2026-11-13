/** Edge runtime에서는 Node 전용 Redis 클라이언트를 로드하지 않는다. */
export function isEdgeRuntime(): boolean {
  return process.env.NEXT_RUNTIME === 'edge';
}

export function redisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL);
}

/**
 * 고정 윈도우 카운터(INCR + EXPIRE).
 * - Edge runtime / REDIS_URL 미설정 / 연결 실패 시 null 반환 → 호출부에서 in-memory fallback.
 * - Node runtime에서는 ./redis-node 를 동적 import 하여 ioredis 번들/로딩을 edge에서 회피한다.
 */
export async function redisFixedWindowHit(
  key: string,
  windowMs: number
): Promise<{ count: number; resetTime: number } | null> {
  if (isEdgeRuntime() || !redisConfigured()) return null;
  try {
    const mod = await import('./redis-node');
    return await mod.redisFixedWindowHitNode(key, windowMs);
  } catch {
    return null;
  }
}

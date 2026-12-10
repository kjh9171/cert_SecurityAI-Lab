/** Edge runtime에서는 Node 전용 Redis 클라이언트를 로드하지 않는다. */
export function isEdgeRuntime(): boolean {
  return process.env.NEXT_RUNTIME === 'edge';
}

export function redisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL);
}

type Hit = { count: number; resetTime: number };

let _nodeHit: ((key: string, windowMs: number) => Promise<Hit | null>) | null = null;

async function getNodeHit() {
  if (_nodeHit) return _nodeHit;
  // 런타임(Node)에서만 로드. Edge 빌드에서는 이 경로를 타지 않도록 NEXT_RUNTIME 가드.
  if (process.env.NEXT_RUNTIME === 'edge' || !redisConfigured()) return null;
  try {
    const mod = await import('./redis-node.js');
    _nodeHit = mod.redisFixedWindowHitNode;
    return _nodeHit;
  } catch {
    return null;
  }
}

/**
 * 고정 윈도우 카운터(INCR + EXPIRE).
 * - Edge runtime / REDIS_URL 미설정 / 연결 실패 시 null 반환 → 호출부에서 in-memory fallback.
 */
export async function redisFixedWindowHit(
  key: string,
  windowMs: number
): Promise<Hit | null> {
  if (process.env.NEXT_RUNTIME === 'edge' || !redisConfigured()) return null;
  try {
    const hit = await getNodeHit();
    if (!hit) return null;
    return await hit(key, windowMs);
  } catch {
    return null;
  }
}

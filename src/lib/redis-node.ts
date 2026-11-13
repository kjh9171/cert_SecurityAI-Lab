import Redis from 'ioredis';

let client: Redis | null = null;
let initAttempted = false;
let disabled = false;

function redisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL);
}

function getRedisClient(): Redis | null {
  if (disabled || !redisConfigured()) return null;
  if (client) return client;
  if (initAttempted) return client;

  initAttempted = true;
  try {
    client = new Redis(process.env.REDIS_URL as string, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 800,
    });
    client.on('error', (err) => {
      console.warn('[Redis] error, falling back to in-memory rate limit:', err?.message || err);
      try {
        client?.disconnect();
      } catch {}
      client = null;
      disabled = true;
    });
    void client.connect().catch((err) => {
      console.warn('[Redis] connect failed, falling back to in-memory rate limit:', err?.message || err);
      try {
        client?.disconnect();
      } catch {}
      client = null;
      disabled = true;
    });
  } catch (err) {
    console.warn('[Redis] init failed, falling back to in-memory rate limit:', err);
    client = null;
    disabled = true;
  }
  return client;
}

export async function redisFixedWindowHitNode(
  key: string,
  windowMs: number
): Promise<{ count: number; resetTime: number } | null> {
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    const redisKey = `rl:${key}`;
    const count = await redis.incr(redisKey);
    let ttlMs = await redis.pttl(redisKey);
    if (ttlMs < 0) {
      await redis.pexpire(redisKey, windowMs);
      ttlMs = windowMs;
    }
    return { count, resetTime: Date.now() + ttlMs };
  } catch {
    return null;
  }
}

type Hit = { count: number; resetTime: number };

type RedisLike = {
  incr: (key: string) => Promise<number>;
  pttl: (key: string) => Promise<number>;
  pexpire: (key: string, ms: number) => Promise<unknown>;
  on: (event: string, cb: (...args: any[]) => void) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
};

let client: RedisLike | null = null;
let initAttempted = false;
let disabled = false;

function redisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL);
}

function loadRedisCtor(): any | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('ioredis');
    return mod?.default ?? mod ?? null;
  } catch {
    return null;
  }
}

function getRedisClient(): RedisLike | null {
  if (disabled || !redisConfigured()) return null;
  if (client) return client;
  if (initAttempted) return client;

  initAttempted = true;
  try {
    const RedisCtor = loadRedisCtor();
    if (!RedisCtor) {
      disabled = true;
      return null;
    }
    client = new RedisCtor(process.env.REDIS_URL as string, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 800,
    });
    client!.on('error', (err: any) => {
      console.warn('[Redis] error, falling back to in-memory rate limit:', err?.message || err);
      try {
        client?.disconnect();
      } catch {}
      client = null;
      disabled = true;
    });
    void client!.connect().catch((err: any) => {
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
): Promise<Hit | null> {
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

type Hit = { count: number; resetTime: number };

type RedisLike = {
  incr: (key: string) => Promise<number>;
  pttl: (key: string) => Promise<number>;
  pexpire: (key: string, ms: number) => Promise<unknown>;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
};

type RedisConstructor = new (url: string, options: Record<string, unknown>) => RedisLike;

let client: RedisLike | null = null;
let initPromise: Promise<RedisLike | null> | null = null;
let disabled = false;

function redisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL);
}

function describeError(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const message = (err as { message?: unknown }).message;
    if (message) return String(message);
  }
  return String(err);
}

async function loadRedisCtor(): Promise<RedisConstructor | null> {
  try {
    const mod: unknown = await import('ioredis');
    const candidate = (mod as { default?: unknown }).default ?? mod;
    return typeof candidate === 'function' ? (candidate as RedisConstructor) : null;
  } catch {
    return null;
  }
}

async function initRedisClient(): Promise<RedisLike | null> {
  try {
    const RedisCtor = await loadRedisCtor();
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
    client!.on('error', (err: unknown) => {
      console.warn('[Redis] error, falling back to in-memory rate limit:', describeError(err));
      try {
        client?.disconnect();
      } catch {}
      client = null;
      disabled = true;
    });
    void client!.connect().catch((err: unknown) => {
      console.warn('[Redis] connect failed, falling back to in-memory rate limit:', describeError(err));
      try {
        client?.disconnect();
      } catch {}
      client = null;
      disabled = true;
    });
    return client;
  } catch (err) {
    console.warn('[Redis] init failed, falling back to in-memory rate limit:', err);
    client = null;
    disabled = true;
    return null;
  }
}

function getRedisClient(): Promise<RedisLike | null> {
  if (disabled || !redisConfigured()) return Promise.resolve(null);
  if (client) return Promise.resolve(client);
  if (!initPromise) {
    initPromise = initRedisClient();
  }
  return initPromise;
}

export async function redisFixedWindowHitNode(
  key: string,
  windowMs: number
): Promise<Hit | null> {
  const redis = await getRedisClient();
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

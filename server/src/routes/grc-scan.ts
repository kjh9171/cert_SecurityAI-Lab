import { Hono } from 'hono';
import { randomBytes } from 'crypto';
import { meetsPlan } from '../lib/plan-guard.js';
import { sanitizeText } from '../lib/sanitize.js';
import { resolveWorkspace, WorkspaceError, canWrite } from '../lib/tenancy.js';
import { requireSession } from '../middleware/auth.js';

const grcScan = new Hono();

grcScan.use('*', requireSession);

const QUEUE = 'grc:scan:jobs';

async function getRedis() {
  if (!process.env.REDIS_URL) return null;
  try {
    const mod = await import('ioredis');
    const Redis = (mod as unknown as { default: new (url: string, opts?: Record<string, unknown>) => { ping: () => Promise<string>; rpush: (k: string, v: string) => Promise<number>; hset: (k: string, o: Record<string, string>) => Promise<number>; hgetall: (k: string) => Promise<Record<string, string>>; expire: (k: string, n: number) => Promise<number>; quit: () => Promise<string> } }).default;
    const client = new Redis(process.env.REDIS_URL, { lazyConnect: true, connectTimeout: 3000, maxRetriesPerRequest: 1 });
    await client.ping();
    return client;
  } catch (e) {
    console.error('redis unavailable for scan queue:', e);
    return null;
  }
}

/**
 * POST /api/grc/scan/external — 비파괴 외부 스캔 작업 등록 (ENTERPRISE)
 * Body: { target: "http(s)://...", organizationId?: string }
 *
 * - nuclei: 읽기 전용 템플릿 (-no-interactsh)
 * - nmap: TCP connect 스캔 (--top-ports 50)
 * 두 개 모두 격리된 scanner 프로필에서만 실행된다.
 */
grcScan.post('/external', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'ENTERPRISE')) {
    return c.json({ message: '외부 스캔은 Enterprise 플랜에서만 이용 가능합니다.', upgrade: true }, 403);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 JSON 요청입니다.' }, 400);
  }

  const rawTarget = sanitizeText(String((body as Record<string, unknown>)?.target ?? '')).trim();
  if (!rawTarget || rawTarget.length > 512) {
    return c.json({ message: 'target(http/https URL)이 필요합니다.' }, 400);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawTarget);
  } catch {
    return c.json({ message: '유효한 http/https URL을 입력해 주세요.' }, 400);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return c.json({ message: 'http/https 스킴만 허용됩니다.' }, 400);
  }
  if (parsed.username || parsed.password) {
    return c.json({ message: 'URL에 자격증명(user:pass@)을 포함할 수 없습니다.' }, 400);
  }
  const host = parsed.hostname;
  if (!host || host.length > 253) {
    return c.json({ message: '호스트가 유효하지 않습니다.' }, 400);
  }

  const organizationId =
    typeof (body as Record<string, unknown>)?.organizationId === 'string' && String((body as Record<string, unknown>).organizationId).trim()
      ? String((body as Record<string, unknown>).organizationId).trim()
      : undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }
  if (!canWrite(workspace)) {
    return c.json({ message: '스캔을 등록할 권한이 없습니다.' }, 403);
  }

  const redis = await getRedis();
  if (!redis) {
    return c.json(
      {
        message: '스캐너가 활성화되어 있지 않습니다. 서버에서 "docker compose --profile scanner up -d" 를 실행한 후 다시 시도해 주세요.',
        code: 'SCANNER_OFFLINE',
      },
      503,
    );
  }

  const jobId = `scan_${randomBytes(8).toString('hex')}`;
  try {
    await redis.rpush(
      QUEUE,
      JSON.stringify({ id: jobId, target: parsed.toString(), organizationId: workspace.organizationId, requestedBy: user.id, requestedAt: new Date().toISOString() }),
    );
    await redis.hset(`grc:scan:status:${jobId}`, {
      status: 'queued',
      target: parsed.toString(),
      createdAt: new Date().toISOString(),
    });
    await redis.expire(`grc:scan:status:${jobId}`, 60 * 60 * 24 * 30);
  } finally {
    await redis.quit().catch(() => {});
  }

  return c.json({ jobId, status: 'queued', target: parsed.toString() }, 201);
});

// GET /api/grc/scan/external?jobId=scan_...
grcScan.get('/external', async (c) => {
  const jobId = c.req.query('jobId') ?? '';
  if (!/^scan_[a-f0-9]{16}$/.test(jobId)) {
    return c.json({ message: 'jobId가 올바르지 않습니다.' }, 400);
  }

  const redis = await getRedis();
  if (!redis) {
    return c.json({ message: '스캐너가 활성화되어 있지 않습니다.', code: 'SCANNER_OFFLINE' }, 503);
  }

  try {
    const status = await redis.hgetall(`grc:scan:status:${jobId}`);
    if (!status || Object.keys(status).length === 0) {
      return c.json({ message: '작업을 찾을 수 없습니다.' }, 404);
    }
    return c.json({ jobId, ...status });
  } finally {
    await redis.quit().catch(() => {});
  }
});

export default grcScan;

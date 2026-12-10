import { Hono, type Context } from 'hono';
import { requireSession } from '../middleware/auth.js';
import { readEvidenceFile } from '../lib/evidence-storage.js';

const uploads = new Hono();

/**
 * Hono 4 의 `*` 와일드카드는 `c.req.param('*')` 로 값을 돌려주지 않는다.
 * (라우터가 wildcard 를 named param 으로 등록하지 않음)
 * 따라서 `c.req.routePath`(예: `/api/uploads/evidence/*`)에서 prefix 를 구해
 * `c.req.path`(디코딩된 전체 경로)의 나머지를 직접 계산한다.
 */
function wildcardRemainder(c: Context): string {
  const routePath = c.req.routePath;
  if (!routePath.endsWith('/*')) return '';
  const prefix = routePath.slice(0, -1); // trailing slash 유지: /api/uploads/evidence/
  return c.req.path.startsWith(prefix) ? c.req.path.slice(prefix.length) : '';
}

/**
 * GET /api/uploads/evidence/*path
 * 소유자(또는 관리자)만 열람 가능한 증적자료 다운로드 라우트.
 * (파일 시스템 또는 Vercel Blob private 저장소)
 */
uploads.get('/evidence/*', requireSession, async (c) => {
  const user = c.get('user');

  const remainder = wildcardRemainder(c);
  const segments = remainder ? remainder.split('/') : [];
  if (segments.length !== 3) {
    return c.json({ error: '잘못된 파일 경로입니다.' }, 400);
  }

  const [userId, recordId, fileName] = segments;
  if ([userId, recordId, fileName].some((s) => !s || s === '..' || s.includes('\0') || s.includes('/') || s.includes('\\'))) {
    return c.json({ error: '잘못된 파일 경로입니다.' }, 400);
  }

  // 소유자 또는 관리자만 열람 가능
  const isAdmin = user.role === 'ADMIN';
  if (userId !== user.id && !isAdmin) {
    return c.json({ error: '파일 열람 권한이 없습니다.' }, 403);
  }

  try {
    const file = await readEvidenceFile({ userId, recordId, fileName });
    if (!file) {
      return c.json({ error: '파일을 찾을 수 없습니다.' }, 404);
    }

    return c.body(new Uint8Array(file.data), 200, {
      'Content-Type': file.contentType,
      'Content-Length': String(file.size),
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
  } catch (error) {
    console.error('[Evidence Download Error]', error);
    return c.json({ error: '파일을 찾을 수 없습니다.' }, 404);
  }
});

export default uploads;

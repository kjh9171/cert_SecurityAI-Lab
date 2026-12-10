import { Hono, type Context } from 'hono';
import { createHash } from 'crypto';
import { prisma } from '../lib/prisma.js';
import { logActivity } from '../lib/activity.js';
import { sendTelegramAlert } from '../lib/telegram.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

function requireAdmin(c: Context): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

// ---------------------------------------------------------------------------
// /api/admin/network-topology
// ---------------------------------------------------------------------------

export const adminNetworkTopology = new Hono();

adminNetworkTopology.use('*', requireSession);

adminNetworkTopology.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');
    const page = Math.max(1, parseInt(c.req.query('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(c.req.query('pageSize') || '20')));
    const search = c.req.query('search') || '';
    const skip = (page - 1) * pageSize;

    if (id) {
      const topology = await prisma.networkTopology.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });
      if (!topology) {
        return c.json({ message: '구성도를 찾을 수 없습니다.' }, 404);
      }
      return c.json({ topology });
    }

    const where = search
      ? { name: { contains: search, mode: 'insensitive' as const } }
      : {};

    const [topologies, total] = await Promise.all([
      prisma.networkTopology.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.networkTopology.count({ where }),
    ]);

    return c.json({
      topologies,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('[Admin NetworkTopology GET Error]', error);
    return c.json({ message: '네트워크 구성도 조회 중 오류가 발생했습니다.' }, 500);
  }
});

adminNetworkTopology.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');
    if (!id) {
      return c.json({ message: 'ID가 필요합니다.' }, 400);
    }

    const existing = await prisma.networkTopology.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!existing) {
      return c.json({ message: '구성도가 존재하지 않습니다.' }, 404);
    }

    await prisma.networkTopology.delete({ where: { id } });

    await logActivity({
      userId: guard.id,
      type: 'NETWORK_DIAGRAM_DELETE',
      action: `관리자가 사용자 "${existing.user.name || existing.user.email}"의 네트워크 구성도 "${existing.name}"을(를) 삭제함`,
      target: id,
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('[Admin NetworkTopology DELETE Error]', error);
    return c.json({ message: '네트워크 구성도 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/feature-flags
// ---------------------------------------------------------------------------

export const adminFeatureFlags = new Hono();

adminFeatureFlags.use('*', requireSession);

adminFeatureFlags.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const flags = await prisma.featureFlag.findMany({
      orderBy: { key: 'asc' },
    });

    return c.json({ flags });
  } catch (error) {
    console.error('[Get Feature Flags Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

adminFeatureFlags.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const body = await c.req.json();
    const { key, name, description, enabled, plans } = body;

    if (!key || !name) {
      return c.json({ message: '키와 이름은 필수입니다.' }, 400);
    }

    const flag = await prisma.featureFlag.create({
      data: {
        key,
        name,
        description,
        enabled: enabled ?? false,
        plans: plans ?? [],
      },
    });

    return c.json({ flag }, 201);
  } catch (error) {
    console.error('[Create Feature Flag Error]', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return c.json({ message: '이미 존재하는 키입니다.' }, 409);
    }
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

adminFeatureFlags.patch('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const body = await c.req.json();
    const { id, key, name, description, enabled, plans } = body;

    if (!id) {
      return c.json({ message: 'ID가 필요합니다.' }, 400);
    }

    const flag = await prisma.featureFlag.update({
      where: { id },
      data: {
        ...(key && { key }),
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(enabled !== undefined && { enabled }),
        ...(plans !== undefined && { plans }),
      },
    });

    return c.json({ flag });
  } catch (error) {
    console.error('[Update Feature Flag Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

adminFeatureFlags.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');

    if (!id) {
      return c.json({ message: 'ID가 필요합니다.' }, 400);
    }

    await prisma.featureFlag.delete({ where: { id } });

    return c.json({ message: '기능 플래그가 삭제되었습니다.' });
  } catch (error) {
    console.error('[Delete Feature Flag Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/page-access
// ---------------------------------------------------------------------------

export const adminPageAccess = new Hono();

adminPageAccess.use('*', requireSession);

adminPageAccess.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    // 모든 오버라이드를 사용자 정보와 함께 조회 (최신순)
    const overrides = await prisma.pageAccessOverride.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, plan: true } },
      },
    });

    return c.json({ overrides });
  } catch (error) {
    console.error('[PageAccess GET Error]', error);
    return c.json({ message: '조회 중 오류가 발생했습니다.' }, 500);
  }
});

// POST: 새 페이지 접근 오버라이드 생성 또는 업데이트
// 동일 사용자+페이지 조합이 이미 있으면 업데이트(Upsert)
adminPageAccess.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const body = await c.req.json();
    const { userId, pagePath, access, reason, expiresAt } = body;

    // 필수 값 검증
    if (!userId || !pagePath || !access) {
      return c.json(
        { message: '필수 항목(userId, pagePath, access)이 누락되었습니다.' },
        400
      );
    }

    // access 값 검증 (ALLOW 또는 DENY만 허용)
    if (!['ALLOW', 'DENY'].includes(access)) {
      return c.json({ message: 'access는 ALLOW 또는 DENY만 가능합니다.' }, 400);
    }

    // 대상 사용자 존재 확인
    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return c.json({ message: '대상 사용자를 찾을 수 없습니다.' }, 404);
    }

    // expiresAt 문자열 → Date 변환 (제공된 경우)
    const expiresAtDate = expiresAt ? new Date(expiresAt) : null;

    // Upsert: 동일 사용자+페이지 조합이 있으면 업데이트, 없으면 생성
    const override = await prisma.pageAccessOverride.upsert({
      where: { userId_pagePath: { userId, pagePath } },
      update: { access, reason, expiresAt: expiresAtDate },
      create: { userId, pagePath, access, reason, expiresAt: expiresAtDate },
    });

    return c.json({ override, message: '저장되었습니다.' });
  } catch (error) {
    console.error('[PageAccess POST Error]', error);
    return c.json({ message: '저장 중 오류가 발생했습니다.' }, 500);
  }
});

// DELETE: 페이지 접근 오버라이드 삭제
// query param: ?id=overrideId
adminPageAccess.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');

    if (!id) {
      return c.json({ message: '삭제할 항목 ID가 필요합니다.' }, 400);
    }

    // 존재 확인 후 삭제
    const existing = await prisma.pageAccessOverride.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ message: '해당 항목을 찾을 수 없습니다.' }, 404);
    }

    await prisma.pageAccessOverride.delete({ where: { id } });

    return c.json({ message: '삭제되었습니다.' });
  } catch (error) {
    console.error('[PageAccess DELETE Error]', error);
    return c.json({ message: '삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/law-watch
// ---------------------------------------------------------------------------

const LAW_WATCH_FEEDS = [
  { name: '최신시행법령', url: 'http://open.moleg.go.kr/data/xml/ll_rssSH02.xml' },
  { name: '최신시행예정법령', url: 'http://open.moleg.go.kr/data/xml/ll_rssSH03.xml' },
] as const;

const LAW_WATCH_KEYWORDS = [
  '개인정보',
  '정보통신망',
  '정보보호',
  '정보통신',
  '신용정보',
  '전자금융',
  '위치정보',
  '가명정보',
  'ISMS',
  '아세안',
  '정보주체',
  '클라우드',
] as const;

interface LawItem {
  title: string;
  link: string;
  pubDate: string;
  description: string;
  source: string;
}

function decodeXml(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<br\s*\/?>/gi, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? decodeXml(match[1]) : '';
}

/** RSS 2.0 피드를 LawItem 배열로 파싱 (의존성 없는 정규식 기반, RSS는 구조가 안정적) */
function parseRssItems(xml: string, source = 'feed'): LawItem[] {
  if (!xml) return [];
  const items: LawItem[] = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/g) ?? [];
  for (const block of blocks) {
    const title = extractTag(block, 'title');
    if (!title) continue;
    items.push({
      title,
      link: extractTag(block, 'link'),
      pubDate: extractTag(block, 'pubDate'),
      description: extractTag(block, 'description'),
      source,
    });
  }
  return items;
}

/** 키워드에 걸리는 항목만 필터 (제목+설명 기준) */
function filterRelevant(items: LawItem[], keywords: readonly string[] = LAW_WATCH_KEYWORDS): LawItem[] {
  return items.filter((item) => {
    const haystack = `${item.title} ${item.description}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
  });
}

/** 변경 감지용 해시 — guid(link) 기준 정렬 후 sha256 */
function computeChangeHash(items: LawItem[]): string {
  const key = items
    .map((item) => item.link || item.title)
    .sort()
    .join('|');
  return createHash('sha256').update(key).digest('hex');
}

interface LawWatchResult {
  changed: boolean;
  checkedFeeds: number;
  totalItems: number;
  relevantItems: LawItem[];
  previousHash: string | null;
  currentHash: string;
  error: string | null;
}

/**
 * 피드를 확인하고, 관련 항목이 바뀌었으면 Telegram + 관리자 Notification으로 알린다.
 */
async function checkLawUpdates(): Promise<LawWatchResult> {
  const allItems: LawItem[] = [];
  let feedError: string | null = null;

  for (const feed of LAW_WATCH_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'cert-securityai-lab-law-watch' },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      allItems.push(...parseRssItems(xml, feed.name));
    } catch (e) {
      feedError = `${feed.name}: ${e instanceof Error ? e.message : String(e)}`;
      console.error('law-watch feed failed:', feedError);
    }
  }

  const relevant = filterRelevant(allItems);
  const currentHash = computeChangeHash(relevant);

  let previousHash: string | null = null;
  try {
    const flag = await prisma.featureFlag.findUnique({ where: { key: 'law_watch.state' } });
    previousHash = flag?.value ?? null;
  } catch (e) {
    console.error('law-watch read flag failed:', e);
  }

  if (previousHash === currentHash) {
    return { changed: false, checkedFeeds: LAW_WATCH_FEEDS.length, totalItems: allItems.length, relevantItems: relevant, previousHash, currentHash, error: feedError };
  }

  // 상태 저장 (upsert)
  try {
    await prisma.featureFlag.upsert({
      where: { key: 'law_watch.state' },
      create: { key: 'law_watch.state', name: '법령 개정 감시 상태', description: 'law-watch RSS 해시', enabled: true, plans: ['ENTERPRISE'], value: currentHash },
      update: { value: currentHash },
    });
  } catch (e) {
    console.error('law-watch save flag failed:', e);
  }

  // 관리자 알림 (이전 해시가 없는 최초 실행은 알림 생략)
  if (previousHash !== null) {
    const summary = relevant
      .slice(0, 10)
      .map((item) => `• [${item.source}] ${item.title}`)
      .join('\n');
    sendTelegramAlert(
      ['<b>법령 개정 감지</b>', `개인정보/정보통신 관련 법령 개정이 감지되었습니다.`, summary || '(상세 항목 없음)'].join('\n'),
    ).catch(() => {});

    try {
      const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: 'system',
            title: '법령 개정 감지',
            message: `개인정보/정보통신 관련 법령 개정 ${relevant.length}건이 감지되었습니다. 관리자 콘솔에서 확인하세요.`,
            link: '/admin',
          })),
        });
      }
    } catch (e) {
      console.error('law-watch notify failed:', e);
    }
  }

  return { changed: true, checkedFeeds: LAW_WATCH_FEEDS.length, totalItems: allItems.length, relevantItems: relevant, previousHash, currentHash, error: feedError };
}

export const adminLawWatch = new Hono();

adminLawWatch.use('*', requireSession);

adminLawWatch.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const flag = await prisma.featureFlag.findUnique({ where: { key: 'law_watch.state' } });
    return c.json({
      key: 'law_watch.state',
      lastHash: flag?.value ?? null,
      updatedAt: flag?.updatedAt ?? null,
    });
  } catch (error) {
    console.error('law-watch GET failed:', error);
    return c.json({ message: '상태 조회 중 오류가 발생했습니다.' }, 500);
  }
});

adminLawWatch.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const result = await checkLawUpdates();
    return c.json(result);
  } catch (error) {
    console.error('law-watch POST failed:', error);
    return c.json({ message: '법령 감시 점검 중 오류가 발생했습니다.' }, 500);
  }
});

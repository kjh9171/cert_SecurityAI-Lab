/**
 * 법령 개정 감시 실행 스크립트 (운영 컨테이너에서 동작)
 *
 * 실행:
 *   npx tsx scripts/law-watch.ts
 *
 * 호스트 cron 예시 (매일 09:00):
 *   0 9 * * * cd /path/to/audit2microsaas && docker compose exec -T app npx tsx scripts/law-watch.ts
 *
 * 주의: src/lib/grc/law-watch.ts 와 동일한 감지 로직을 여기서도 유지한다 (컨테이너에 src 없음).
 */
import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

const LAW_WATCH_FEEDS = [
  { name: '최신시행법령', url: 'http://open.moleg.go.kr/data/xml/ll_rssSH02.xml' },
  { name: '최신시행예정법령', url: 'http://open.moleg.go.kr/data/xml/ll_rssSH03.xml' },
];
const LAW_WATCH_KEYWORDS = [
  '개인정보', '정보통신망', '정보보호', '정보통신', '신용정보', '전자금융',
  '위치정보', '가명정보', 'ISMS', '정보주체', '클라우드',
];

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

function parseRssItems(xml: string, source: string) {
  const items: Array<{ title: string; link: string; pubDate: string; description: string }> = [];
  for (const block of xml.match(/<item[\s\S]*?<\/item>/g) ?? []) {
    const title = extractTag(block, 'title');
    if (title) {
      items.push({
        title,
        link: extractTag(block, 'link'),
        pubDate: extractTag(block, 'pubDate'),
        description: extractTag(block, 'description'),
      });
    }
  }
  return items.map((i) => ({ ...i, source }));
}

function hash(items: Array<{ link: string; title: string }>): string {
  const key = items.map((i) => i.link || i.title).sort().join('|');
  return createHash('sha256').update(key).digest('hex');
}

async function main() {
  const all: Array<{ title: string; link: string; pubDate: string; description: string; source: string }> = [];
  for (const feed of LAW_WATCH_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'cert-securityai-lab-law-watch' },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      all.push(...parseRssItems(await res.text(), feed.name));
    } catch (e) {
      console.error(`feed failed [${feed.name}]:`, e instanceof Error ? e.message : e);
    }
  }

  const relevant = all.filter((item) => {
    const haystack = `${item.title} ${item.description}`.toLowerCase();
    return LAW_WATCH_KEYWORDS.some((kw) => haystack.includes(kw.toLowerCase()));
  });
  const currentHash = hash(relevant);

  const flag = await prisma.featureFlag.findUnique({ where: { key: 'law_watch.state' } });
  const previousHash = flag?.value ?? null;

  console.log(JSON.stringify({
    totalItems: all.length,
    relevant: relevant.slice(0, 5).map((i) => i.title),
    relevantCount: relevant.length,
    changed: previousHash !== currentHash,
    previousHash,
    currentHash,
  }, null, 2));

  if (previousHash === currentHash) {
    console.log('변경 없음 — 알림 없이 종료합니다.');
    return;
  }

  await prisma.featureFlag.upsert({
    where: { key: 'law_watch.state' },
    create: {
      key: 'law_watch.state',
      name: '법령 개정 감시 상태',
      description: 'law-watch RSS 해시',
      enabled: true,
      plans: ['ENTERPRISE'],
      value: currentHash,
    },
    update: { value: currentHash },
  });

  if (previousHash !== null) {
    // 텔레그램 알림은 컨테이너 env TELEGRAM_* 에 의존
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (botToken && chatId) {
      const text = ['<b>법령 개정 감지</b>', `개인정보/정보통신 관련 법령 개정이 감지되었습니다.`,
        ...relevant.slice(0, 8).map((i) => `• [${i.source}] ${i.title}`)].join('\n');
      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      });
      console.log('telegram send:', res.ok ? 'ok' : `failed (${res.status})`);
    }
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: 'system',
          title: '법령 개정 감지',
          message: `개인정보/정보통신 관련 법령 개정 ${relevant.length}건이 감지되었습니다.`,
          link: '/admin',
        })),
      });
    }
  } else {
    console.log('최초 실행 — 기준 해시 저장만 수행 (알림 미발송).');
  }
}

main()
  .catch((e) => {
    console.error('law-watch failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

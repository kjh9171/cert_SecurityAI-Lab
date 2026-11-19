/**
 * 법령 개정 감시 (법령정보 알림)
 *
 * 국가법령정보센터(open.moleg.go.kr) 공식 RSS의 "시행법령/시행예정법령" 피드를 감시하여
 * ISMS-P/개인정보보호와 관련된 키워드에 해당하는 법령 개정을 감지한다.
 * 감지 시: FeatureFlag(law_watch.state)에 해시 저장 + 관리자 Telegram 알림 + Notification 생성.
 *
 * 순수 함수(parseRssItems/filterRelevant/computeChangeHash)는 단위테스트 가능하다.
 */

import { createHash } from 'crypto';
import prisma from '@/lib/prisma';
import { sendTelegramAlert } from '@/lib/telegram';

export const LAW_WATCH_FEEDS = [
  { name: '최신시행법령', url: 'http://open.moleg.go.kr/data/xml/ll_rssSH02.xml' },
  { name: '최신시행예정법령', url: 'http://open.moleg.go.kr/data/xml/ll_rssSH03.xml' },
] as const;

export const LAW_WATCH_KEYWORDS = [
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

export interface LawItem {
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
export function parseRssItems(xml: string, source = 'feed'): LawItem[] {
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
export function filterRelevant(items: LawItem[], keywords: readonly string[] = LAW_WATCH_KEYWORDS): LawItem[] {
  return items.filter((item) => {
    const haystack = `${item.title} ${item.description}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
  });
}

/** 변경 감지용 해시 — guid(link) 기준 정렬 후 sha256 */
export function computeChangeHash(items: LawItem[]): string {
  const key = items
    .map((item) => item.link || item.title)
    .sort()
    .join('|');
  return createHash('sha256').update(key).digest('hex');
}

export interface LawWatchResult {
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
export async function checkLawUpdates(): Promise<LawWatchResult> {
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

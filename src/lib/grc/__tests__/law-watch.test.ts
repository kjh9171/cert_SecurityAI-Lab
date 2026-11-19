import {
  parseRssItems,
  filterRelevant,
  computeChangeHash,
  type LawItem,
} from '@/lib/grc/law-watch';

const SAMPLE_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>법제처 최근시행법령</title>
    <item><title>개인정보 보호법 시행령</title><link>http://example.kr/1</link><description>일부개정</description><pubDate>Thu, 03 Jul 2026 15:00:00 GMT</pubDate></item>
    <item><title>해양수산부령 개정안</title><link>http://example.kr/2</link><description>수산업 관련</description><pubDate>Thu, 03 Jul 2026 15:00:00 GMT</pubDate></item>
    <item><title><![CDATA[정보통신망법 개정안]]></title><link>http://example.kr/3</link><description><![CDATA[정보통신망 이용촉진 및 정보보호 등에 관한 법률]]></description><pubDate>Thu, 03 Jul 2026 15:00:00 GMT</pubDate></item>
  </channel>
</rss>`;

describe('parseRssItems', () => {
  test('item을 파싱한다 (CDATA 포함)', () => {
    const items = parseRssItems(SAMPLE_RSS, '테스트');
    expect(items).toHaveLength(3);
    expect(items[0].title).toBe('개인정보 보호법 시행령');
    expect(items[2].title).toBe('정보통신망법 개정안');
    expect(items[2].description).toContain('정보보호');
    expect(items[0].source).toBe('테스트');
  });

  test('빈/잘못된 입력은 빈 배열', () => {
    expect(parseRssItems('')).toEqual([]);
    expect(parseRssItems('not xml')).toEqual([]);
  });
});

describe('filterRelevant', () => {
  const items: LawItem[] = [
    { title: '개인정보 보호법 시행령', link: '/1', pubDate: '', description: '개정', source: 'a' },
    { title: '해양수산부령', link: '/2', pubDate: '', description: '수산업', source: 'a' },
    { title: '정보통신망법 개정', link: '/3', pubDate: '', description: '이용촉진', source: 'b' },
  ];

  test('키워드에 걸리는 항목만 반환한다', () => {
    const filtered = filterRelevant(items);
    expect(filtered.map((i) => i.link)).toEqual(['/1', '/3']);
  });

  test('키워드가 없으면 빈 결과', () => {
    expect(filterRelevant(items, ['없는키워드xyz'])).toEqual([]);
  });
});

describe('computeChangeHash', () => {
  const items: LawItem[] = [
    { title: 'A', link: '/b', pubDate: '', description: '', source: 'x' },
    { title: 'B', link: '/a', pubDate: '', description: '', source: 'x' },
  ];

  test('입력 순서와 무관하게 같은 해시', () => {
    expect(computeChangeHash(items)).toBe(computeChangeHash([...items].reverse()));
  });

  test('항목이 바뀌면 해시가 달라진다', () => {
    const changed = [...items, { title: 'C', link: '/c', pubDate: '', description: '', source: 'x' }];
    expect(computeChangeHash(items)).not.toBe(computeChangeHash(changed));
  });

  test('sha256 길이 64', () => {
    expect(computeChangeHash(items)).toHaveLength(64);
  });
});

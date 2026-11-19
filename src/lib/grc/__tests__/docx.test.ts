import { markdownToDocxBuffer, parseInline } from '@/lib/grc/docx';

describe('parseInline', () => {
  test('굵은 글씨를 토큰으로 분리한다', () => {
    expect(parseInline('보통 **굵게** 보통')).toEqual([
      { text: '보통 ', bold: false },
      { text: '굵게', bold: true },
      { text: ' 보통', bold: false },
    ]);
  });

  test('일반 텍스트는 단일 토큰', () => {
    expect(parseInline('그냥 텍스트')).toEqual([{ text: '그냥 텍스트', bold: false }]);
  });

  test('중첩 없는 ** 는 그대로 둔다', () => {
    expect(parseInline('a ** b')).toEqual([{ text: 'a ** b', bold: false }]);
  });
});

describe('markdownToDocxBuffer', () => {
  test('유효한 DOCX(zip) 버퍼를 생성한다', async () => {
    const md = [
      '# 정보보호정책서',
      '',
      '## 1. 목적',
      '본 정책은 **중요한** 자산을 보호한다.',
      '',
      '- 첫 번째 항목',
      '- 두 번째 항목',
      '',
      '1. 첫 단계',
      '2. 둘째 단계',
      '',
      '## 2. 범위',
      '모두 적용된다.',
    ].join('\n');
    const buffer = await markdownToDocxBuffer('테스트 정책서', md);
    expect(buffer.length).toBeGreaterThan(1000);
    // DOCX는 ZIP — 매직넘버 PK\x03\x04 확인
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);
    expect(buffer[2]).toBe(0x03);
    expect(buffer[3]).toBe(0x04);
  });
});

import { lineDiff, diffStats } from '@/lib/diff';

describe('lineDiff', () => {
  test('동일 텍스트는 모두 same', () => {
    const lines = lineDiff('a\nb\nc', 'a\nb\nc');
    expect(lines.every((l) => l.type === 'same')).toBe(true);
    expect(lines).toHaveLength(3);
  });

  test('중간에 삽입된 라인은 added', () => {
    const lines = lineDiff('a\nc', 'a\nb\nc');
    expect(lines.map((l) => l.type)).toEqual(['same', 'added', 'same']);
    expect(lines[1].text).toBe('b');
  });

  test('삭제된 라인은 removed', () => {
    const lines = lineDiff('a\nb\nc', 'a\nc');
    expect(lines.map((l) => l.type)).toEqual(['same', 'removed', 'same']);
  });

  test('수정은 removed + added 쌍', () => {
    const lines = lineDiff('v1: 10조\nexist', 'v2: 10조\nexist');
    const types = lines.map((l) => l.type);
    expect(types).toContain('removed');
    expect(types).toContain('added');
    expect(types).toContain('same');
  });

  test('diffStats가 정확히 집계한다', () => {
    const lines = lineDiff('1\n2\n3\n4', '1\nX\n3\nY');
    const stats = diffStats(lines);
    expect(stats.same).toBe(2);
    expect(stats.added + stats.removed).toBe(4); // 2 removed + 2 added
  });

  test('순서가 섞여도 LCS가 최대 일치를 찾는다', () => {
    const lines = lineDiff('a\nb', 'b\na');
    // LCS length 1 — same 1개 이상이어야 함
    const stats = diffStats(lines);
    expect(stats.same).toBeGreaterThanOrEqual(1);
  });
});

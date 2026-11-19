/**
 * 라인 단위 diff (LCS 기반) — 조항 변경 추적용.
 * 정책 초안 ↔ 이전 버전 비교에 사용.
 */

export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

const MAX_DP_LINES = 1000;

/** oldText → newText 변환 결과 라인 목록. 같은 내용은 same. */
export function lineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const n = a.length;
  const m = b.length;

  if (n <= MAX_DP_LINES && m <= MAX_DP_LINES) {
    // 정석 LCS DP + 역추적
    const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = 1; i <= n; i += 1) {
      for (let j = 1; j <= m; j += 1) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const out: DiffLine[] = [];
    let i = n;
    let j = m;
    const stack: DiffLine[] = [];
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1]) {
        stack.push({ type: 'same', text: a[i - 1] });
        i -= 1;
        j -= 1;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) {
        stack.push({ type: 'removed', text: a[i - 1] });
        i -= 1;
      } else {
        stack.push({ type: 'added', text: b[j - 1] });
        j -= 1;
      }
    }
    while (i > 0) {
      stack.push({ type: 'removed', text: a[i - 1] });
      i -= 1;
    }
    while (j > 0) {
      stack.push({ type: 'added', text: b[j - 1] });
      j -= 1;
    }
    while (stack.length > 0) out.push(stack.pop()!);
    return out;
  }

  // 대용량 폴백: 접두/접미 공통 구간은 same, 중간은 removed/added
  let start = 0;
  while (start < Math.min(n, m) && a[start] === b[start]) start += 1;
  let endA = n;
  let endB = m;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const out: DiffLine[] = [];
  for (let k = 0; k < start; k += 1) out.push({ type: 'same', text: a[k] });
  for (let k = start; k < endA; k += 1) out.push({ type: 'removed', text: a[k] });
  for (let k = start; k < endB; k += 1) out.push({ type: 'added', text: b[k] });
  for (let k = endA; k < n; k += 1) out.push({ type: 'same', text: a[k] });
  return out;
}

export interface DiffStats {
  added: number;
  removed: number;
  same: number;
}

export function diffStats(lines: DiffLine[]): DiffStats {
  let added = 0;
  let removed = 0;
  let same = 0;
  for (const line of lines) {
    if (line.type === 'added') added += 1;
    else if (line.type === 'removed') removed += 1;
    else same += 1;
  }
  return { added, removed, same };
}

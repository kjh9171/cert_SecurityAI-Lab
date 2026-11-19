/**
 * PII 마스킹 레이어 (명세 §Mandatory: 외부 LLM 호출 전 비식별화)
 *
 * 외부 LLM API로 나가는 프롬프트에서 고객사 IP, 계정명, 내부 도메인,
 * 전화번호, 주민등록번호 유사 패턴을 결정론적 토큰([IP_1] 등)으로 치환한다.
 * - 양방향 복호화 불필요(출력 미사용) — 단방향 마스킹.
 * - 마스킹 결과는 원문 구조를 유지하므로 모델은 문맥을 그대로 이해할 수 있다.
 */

export interface PiiMaskResult {
  masked: string;
  hits: Array<{ type: string; token: string }>;
}

interface MaskPattern {
  type: string;
  regex: RegExp;
}

const PATTERNS: MaskPattern[] = [
  { type: 'RRN', regex: /\b\d{6}-[1-4]\d{6}\b/g }, // 주민등록번호 유사
  { type: 'PHONE', regex: /\b01[016789]-?\d{3,4}-?\d{4}\b/g },
  { type: 'EMAIL', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'IPV4', regex: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
  { type: 'MAC', regex: /\b(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}\b/g },
  { type: 'INTERNAL_HOST', regex: /\b[A-Za-z0-9][A-Za-z0-9-]*(?:\.[A-Za-z0-9][A-Za-z0-9-]*)*\.(?:local|internal|corp|lan|home\.arpa)\b/gi },
  { type: 'ACCOUNT', regex: /\b(?:user(?:name)?|account|uid|login)[ \t]*[:=][ \t]*["']?[A-Za-z0-9._@-]{2,}["']?/gi },
];

/**
 * 입력 텍스트의 PII를 마스킹한다.
 * @param input 원문 (사용자 제공 컨텍스트)
 * @param maxLength 선택적 최대 길이 (넘으면 잘라냄)
 */
export function maskPII(input: string, maxLength = 8000): PiiMaskResult {
  const hits: Array<{ type: string; token: string }> = [];
  let masked = (input ?? '').slice(0, maxLength);

  for (const { type, regex } of PATTERNS) {
    const counter = { n: 0 };
    masked = masked.replace(regex, () => {
      counter.n += 1;
      const token = `[${type}_${counter.n}]`;
      hits.push({ type, token });
      // ACCOUNT 패턴은 `user=<값>` 전체를 치환하므로 접두어는 유지할 수 없음 — 토큰만 남긴다.
      return token;
    });
  }

  return { masked, hits };
}

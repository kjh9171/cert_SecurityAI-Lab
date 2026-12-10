/**
 * 하이브리드 검색(키워드 기반 Phase A) — Grounded Compliance 판정의 근거 리트리버.
 *
 * ISMS-P 통제항목 마스터(~100건)는 작으므로 DB에서 전체를 읽어 메모리에서 채점한다.
 * pgvector 도입(Phase 6) 전까지는 키워드/구조적 검색으로 동작하며,
 * 이는 "근거 없으면 판정하지 않음" 원칙(환각 방지)에는 동등하게 부합한다.
 *
 * 순수 함수(tokenize/scoreControl/rankControls)는 DB와 분리되어 단위테스트 가능하다.
 */

import { prisma } from './prisma.js';

export interface ControlRecord {
  code: string;
  domain: string;
  area: string;
  title: string;
  description?: string | null;
  requirement?: string | null;
  keyChecks?: string | null;
  ismsDomain?: string | null;
}

export interface ScoredControl extends ControlRecord {
  score: number;
  matchedTokens: string[];
}

/** 한국어 IT 동의어 확장 — 키워드 리트리버의 한계를 보완 (bge-m3 임베딩과 별개로 적용) */
const SYNONYMS: Record<string, string[]> = {
  // 위탁/외주 → 외부자 (ISMS-P 표준 용어)
  '위탁': ['외부자', '외부'],
  '외주': ['외부자', '외부'],
  '수탁': ['외부자', '위탁'],
  '외부': ['외부자'],
  // 인증/계정
  '계정': ['사용자'],
  '해킹': ['침해', '침입'],
  '침입': ['침해'],
  '공격': ['침해'],
  '패스워드': ['비밀번호', '암호'],
  '바이러스': ['악성코드'],
  '이메일': ['메일'],
  '메일': ['이메일'],
  '인벤토리': ['자산'],
  '결함': ['취약점'],
  '감지': ['탐지'],
  '이중화': ['가용성'],
  '감시': ['모니터링'],
  '관제': ['모니터링'],
  '인가': ['권한'],
  '스캔': ['점검'],
  '진단': ['점검'],
  '모의해킹': ['모의훈련'],
  '모의 침투': ['모의훈련'],
  // IT 약어 한글/영문 변형
  'sw': ['소프트웨어'],
  'pc': ['단말'],
  'os': ['운영체제'],
  'db': ['데이터베이스', '데이터'],
  '데이터베이스': ['db', '데이터'],
  '원격접속': ['vpn', '원격'],
  'usb': ['이동식'],
  'api': ['인터페이스'],
  'ip': ['주소'],
  'crm': ['고객'],
  'erp': ['기업'],
  // 기존 매핑 유지
  '디스크': ['용량', '저장공간'],
  '꽉': ['부족'],
  '가득': ['부족'],
  '로그': ['기록'],
  '비밀번호': ['암호', '인증'],
  '점검': ['검토'],
  '방화벽': ['방화'],
  '백업': ['복구'],
  '개인정보': ['프라이버시'],
  '가상머신': ['가상화'],
  'patch': ['패치', '보안패치'],
  '패치': ['업데이트', '보안패치'],
};

/**
 * 토큰에 동의어를 최대 1개씩 추가.
 * 토큰이 동의어 キー를 부분 포함하는 경우(예: '외주업체' ⊃ '외주')도 확장한다.
 */
function expandSynonyms(tokens: string[]): string[] {
  const out = [...tokens];
  const seen = new Set(tokens);
  const SYN_KEYS = Object.keys(SYNONYMS);
  const addSyns = (key: string) => {
    for (const syn of SYNONYMS[key] ?? []) {
      if (!seen.has(syn) && syn.length >= 2) {
        out.push(syn);
        seen.add(syn);
      }
    }
  };
  for (const t of tokens) {
    addSyns(t);
    if (!(t in SYNONYMS)) {
      // 부분 문자열로 동의어 キー를 찾아 확장 (합성어 대응)
      for (const key of SYN_KEYS) {
        if (key.length >= 2 && t.includes(key) && t !== key) {
          addSyns(key);
        }
      }
    }
  }
  return out;
}

const STOPWORDS = new Set([
  // English
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'for', 'in', 'on', 'with', 'is', 'are', 'be', 'by', 'at',
  // Korean 조사/어미 류 단독 토큰
  '의', '이', '가', '를', '을', '은', '는', '와', '과', '등', '및', '에', '대한', '하는', '한다', '있다', '수', '것', '및의', '위한', '위해', '관한', '관련', '관련',
]);

const KOREAN_SUFFIXES = [
  // 3음절 이상
  '으로는', '로부터', '에서는', '에게는', '관한', '관련', '대한', '위한', '위해',
  // 어미
  '하지', '하고', '하기', '하여', '했다', '한다', '합니다', '습니다', '니다', '은지', '는데', '었습니다',
  // 2음절
  '으로', '부터', '까지', '에게', '에는', '에서', '에는',
  // 1음절 조사
  '의', '이', '가', '를', '을', '은', '는', '와', '과', '에', '로', '도', '만', '서',
].sort((a, b) => b.length - a.length);

/** 한국어 조사/어미 꼬리를 제거해 형태소 근사 토큰을 만든다 (한글 전용, 2자 이상 유지). */
function stripKoreanParticles(token: string): string | null {
  let current = token;
  for (let guard = 0; guard < 4; guard += 1) {
    const suffix = KOREAN_SUFFIXES.find((s) => current.length > s.length + 1 && current.endsWith(s));
    if (!suffix) break;
    current = current.slice(0, current.length - suffix.length);
  }
  return current.length >= 2 ? current : null;
}

/** 쿼리를 소문자 토큰으로 분해. 2자 미만 토큰과 불용어는 제거. */
export function tokenize(query: string): string[] {
  if (!query) return [];
  const raw = query.toLowerCase().match(/[A-Za-z0-9가-힣.]{2,}/g) ?? [];
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const t of raw) {
    const norm = t.replace(/\.+$/, '');
    // 한글이 섞인 토큰만 조사 제거를 시도. 코드 토큰(2.5.1)은 그대로 유지.
    const stripped = /[\uac00-\ud7a3]/.test(norm) && !/^\d+(\.\d+)*$/.test(norm) ? stripKoreanParticles(norm) : norm;
    if (!stripped || stripped.length < 2 || STOPWORDS.has(stripped)) continue;
    if (seen.has(stripped)) continue;
    seen.add(stripped);
    tokens.push(stripped);
  }
  return expandSynonyms(tokens);
}

function countOccurrences(haystack: string, needle: string): number {
  if (!haystack) return 0;
  let count = 0;
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    count += 1;
    idx = haystack.indexOf(needle, idx + needle.length);
  }
  return count;
}

/**
 * 단일 통제항목 채점.
 * - code 정확 포함(쿼리가 "2.5.1"처럼 코드를 명시): +8
 * - title 일치: 토큰당 +5
 * - keyChecks: 토큰당 최대 +2 (상한 4)
 * - requirement/description: 토큰당 최대 +1 (상한 4)
 * - domain/area: 토큰당 +2 (상한 2)
 */
export function scoreControl(control: ControlRecord, tokens: string[]): ScoredControl {
  const title = (control.title ?? '').toLowerCase();
  const description = (control.description ?? '').toLowerCase();
  const requirement = (control.requirement ?? '').toLowerCase();
  const keyChecks = (control.keyChecks ?? '').toLowerCase();
  const domainArea = `${control.domain ?? ''} ${control.area ?? ''}`.toLowerCase();
  const code = (control.code ?? '').toLowerCase();

  let score = 0;
  const matched = new Set<string>();

  const queryHasCode = tokens.some((t) => /^\d+(\.\d+)+$/.test(t));
  if (queryHasCode && code && tokens.includes(code)) {
    score += 8;
    matched.add(code);
  }

  for (const token of tokens) {
    let hit = 0;
    const nTitle = countOccurrences(title, token);
    if (nTitle > 0) hit += 5 * Math.min(nTitle, 2);

    const nCheck = countOccurrences(keyChecks, token);
    if (nCheck > 0) hit += Math.min(2 * nCheck, 4);

    const nDetail = countOccurrences(requirement, token) + countOccurrences(description, token);
    if (nDetail > 0) hit += Math.min(nDetail, 4);

    if (domainArea.includes(token)) hit += 2;

    if (hit > 0) {
      matched.add(token);
      score += hit;
    }
  }

  return { ...control, score, matchedTokens: Array.from(matched) };
}

/** 관련도 상위 limit개를 점수 내림차순으로 반환 (점수 minScore 미만은 제외). */
export function rankControls(
  controls: ControlRecord[],
  query: string,
  limit: number,
  minScore = 3,
): ScoredControl[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  return controls
    .map((c) => scoreControl(c, tokens))
    .filter((c) => c.score >= minScore)
    .sort((a, b) => b.score - a.score || a.code.localeCompare(b.code))
    .slice(0, Math.max(0, limit));
}

export interface RetrieveOptions {
  limit?: number;
  minScore?: number;
  focusControlCodes?: string[];
}

/**
 * ISMS-P 통제항목 마스터에서 근거를 검색한다.
 * focusControlCodes가 주어지면 해당 코드를 점수 무관하게 항상 포함한다(사용자 지정 항목).
 */
export async function retrieveControls(
  query: string,
  { limit = 6, minScore = 3, focusControlCodes = [] }: RetrieveOptions = {},
): Promise<ScoredControl[]> {
  const master = await prisma.iSMSControl.findMany({
    select: {
      code: true,
      domain: true,
      area: true,
      title: true,
      description: true,
      requirement: true,
      keyChecks: true,
      ismsDomain: true,
    },
  });

  const normalized = master.map((m) => ({ ...m, ismsDomain: String(m.ismsDomain) }));
  const ranked = rankControls(normalized, query, limit, minScore);

  if (focusControlCodes.length === 0) return ranked;

  const wanted = new Set(focusControlCodes.map((c) => c.trim()));
  const rankedCodes = new Set(ranked.map((r) => r.code));
  const focused = normalized
    .filter((c) => wanted.has(c.code) && !rankedCodes.has(c.code))
    .map((c) => ({ ...c, score: Number.MAX_SAFE_INTEGER, matchedTokens: [] }));

  return [...focused, ...ranked].slice(0, Math.max(limit, focused.length));
}

/** 인용문 발췌: LLM이 지어낸 인용을 막기 위해 DB에 저장된 요건 텍스트만 사용. */
export function buildExcerpt(control: ControlRecord, maxLength = 240): string {
  const source = control.requirement?.trim() || control.description?.trim() || control.title;
  const text = (source ?? '').replace(/\s+/g, ' ').trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

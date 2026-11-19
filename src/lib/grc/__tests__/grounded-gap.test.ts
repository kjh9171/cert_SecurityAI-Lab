import {
  tokenize,
  rankControls,
  scoreControl,
  buildExcerpt,
  type ControlRecord,
} from '@/lib/grc/retrieval';
import {
  buildCitations,
  normalizeVerdict,
  buildGroundedPrompt,
} from '@/lib/grc/grounded-gap';
import { maskPII } from '@/lib/grc/pii-mask';

const CONTROLS: ControlRecord[] = [
  {
    code: '2.5.1',
    domain: '보호대책',
    area: '접근통제',
    title: '사용자 계정 관리',
    description: '정보시스템 사용자 계정의 신청·등록·변경·삭제 절차를 수립하고 이행한다.',
    requirement: '사용자 계정은 유일하게 부여되어야 하며, 계정 발급·삭제 이력을 관리하여야 한다.',
    keyChecks: '계정 목록 관리, 신청 승인 내역, 삭제 이력',
    ismsDomain: 'PROTECTION',
  },
  {
    code: '2.9.1',
    domain: '보호대책',
    area: '시스템 및 서비스 운영관리',
    title: '변경관리',
    description: '정보시스템의 변경은 사전 영향분석과 승인을 거쳐야 한다.',
    requirement: '변경 요청·영향분석·승인·결과 보고 절차를 수립하고 이행한다.',
    keyChecks: '변경 승인 문서, 롤백 계획',
    ismsDomain: 'PROTECTION',
  },
  {
    code: '1.1.1',
    domain: '관리체계 수립 및 운영',
    area: '정보보호관리체계 수립',
    title: '경영진의 참여',
    description: '정보보호 최고책임자를 지정하고 경영진의 지원을 확보한다.',
    requirement: '정보보호 최고책임자는 정보보호 활동을 총괄하며 경영진은 이를 지원한다.',
    keyChecks: '최고책임자 지정서, 경영진 보고 회의록',
    ismsDomain: 'MANAGEMENT',
  },
];

describe('tokenize', () => {
  test('2자 미만 토큰과 불용어를 제거한다', () => {
    const tokens = tokenize('계정의 관리에 관한 a be 정책');
    expect(tokens).toContain('계정');
    expect(tokens).not.toContain('의');
    expect(tokens).not.toContain('a');
    expect(tokens).not.toContain('be');
  });

  test('통제항목 코드 토큰(2.5.1)을 유지한다', () => {
    expect(tokenize('2.5.1 항목을 확인')).toContain('2.5.1');
  });
});

describe('scoreControl / rankControls', () => {
  test('코드가 질의에 포함되면 최상위로 랭킹된다', () => {
    const ranked = rankControls(CONTROLS, '2.5.1 계정 관리 현황', 6, 1);
    expect(ranked[0].code).toBe('2.5.1');
  });

  test('제목 매칭이 없는 항목은 minScore 미만으로 걸러진다', () => {
    const ranked = rankControls(CONTROLS, '완전히 무관한 질의어 zzzzz', 6, 3);
    expect(ranked).toHaveLength(0);
  });

  test('matchedTokens를 반환한다', () => {
    const scored = scoreControl(CONTROLS[0], ['계정', '관리']);
    expect(scored.score).toBeGreaterThan(0);
    expect(scored.matchedTokens).toContain('계정');
  });
});

describe('buildExcerpt', () => {
  test('requirement를 우선 발췌하고 길이를 제한한다', () => {
    const excerpt = buildExcerpt(CONTROLS[0], 50);
    expect(excerpt.length).toBeLessThanOrEqual(50);
    expect(excerpt.length).toBeGreaterThan(0);
  });
});

describe('buildCitations (환각 인용 폐기)', () => {
  const retrieved = CONTROLS.map((c) => ({ ...c, score: 10, matchedTokens: [] }));

  test('검색된 코드만 인용으로 유지한다', () => {
    const citations = buildCitations(['2.5.1', '9.9.9', '1.1.1'], retrieved);
    expect(citations.map((c) => c.controlCode)).toEqual(['2.5.1', '1.1.1']);
  });

  test('인용 excerpt는 LLM이 아니라 DB 원문에서 가져온다', () => {
    const citations = buildCitations(['2.5.1'], retrieved);
    expect(citations[0].excerpt).toContain('계정');
  });

  test('중복 인용은 제거한다', () => {
    expect(buildCitations(['2.5.1', '2.5.1'], retrieved)).toHaveLength(1);
  });
});

describe('normalizeVerdict (인용 강제)', () => {
  const retrieved = CONTROLS.map((c) => ({ ...c, score: 10, matchedTokens: [] }));

  test('유효 인용이 없으면 INSUFFICIENT_GROUNDING으로 강등된다', () => {
    const verdict = normalizeVerdict(
      { status: 'COMPLIANT', confidence: 90, summary: '양호', citations: ['9.9.9'] },
      retrieved,
      'gemini',
      false,
      0,
    );
    expect(verdict.status).toBe('INSUFFICIENT_GROUNDING');
    expect(verdict.confidence).toBeLessThanOrEqual(30);
    expect(verdict.citations).toHaveLength(0);
  });

  test('유효 인용이 있으면 판정을 유지한다', () => {
    const verdict = normalizeVerdict(
      {
        status: 'GAP',
        confidence: 80,
        summary: '계정 삭제 이력 미관리',
        gapReasons: ['삭제 이력 부재'],
        remediationActions: ['계정 삭제 절차 수립'],
        evidenceRequired: ['계정 목록 조회 결과'],
        citations: ['2.5.1'],
      },
      retrieved,
      'gemini',
      true,
      2,
    );
    expect(verdict.status).toBe('GAP');
    expect(verdict.confidence).toBe(80);
    expect(verdict.citations).toHaveLength(1);
    expect(verdict.piiMasked).toBe(true);
    expect(verdict.maskedEntityCount).toBe(2);
  });

  test('confidence는 0~100으로 클램프된다', () => {
    const verdict = normalizeVerdict(
      { status: 'PARTIAL', confidence: 250, citations: ['2.5.1'] },
      retrieved,
      'gemini',
      false,
      0,
    );
    expect(verdict.confidence).toBe(100);
  });

  test('잘못된 status 값은 INSUFFICIENT_GROUNDING으로 수렴한다', () => {
    const verdict = normalizeVerdict(
      { status: 'COMPLIANTISH', confidence: 50, citations: ['2.5.1'] },
      retrieved,
      'gemini',
      false,
      0,
    );
    expect(verdict.status).toBe('INSUFFICIENT_GROUNDING');
  });
});

describe('buildGroundedPrompt', () => {
  const retrieved = CONTROLS.map((c) => ({ ...c, score: 10, matchedTokens: [] }));

  test('프롬프트에 검색된 통제항목만 포함된다', () => {
    const prompt = buildGroundedPrompt('계정 관리 현황', retrieved);
    expect(prompt).toContain('2.5.1');
    expect(prompt).toContain('2.9.1');
    expect(prompt).toContain('INSUFFICIENT_GROUNDING');
    expect(prompt).toContain('citations');
  });
});

describe('maskPII', () => {
  test('IPv4/이메일/내부 도메인/전화번호/주민등록번호를 마스킹한다', () => {
    const { masked, hits } = maskPII(
      '서버 10.0.0.5 관리자 admin@internal.corp, 내부호스트 gw.local 연락처 010-1234-5678 주민 900101-1234567',
    );
    expect(masked).not.toContain('10.0.0.5');
    expect(masked).not.toContain('admin@internal.corp');
    expect(masked).not.toContain('gw.local');
    expect(masked).not.toContain('010-1234-5678');
    expect(masked).not.toContain('900101-1234567');
    const types = hits.map((h) => h.type);
    expect(types).toEqual(expect.arrayContaining(['IPV4', 'EMAIL', 'INTERNAL_HOST', 'PHONE', 'RRN']));
  });

  test('일반 텍스트는 변경하지 않는다', () => {
    const { masked } = maskPII('ISMS-P 2.5.1 통제항목 점검 결과 이상 없음');
    expect(masked).toContain('ISMS-P 2.5.1');
  });
});

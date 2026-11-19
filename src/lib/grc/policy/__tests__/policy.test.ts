/**
 * Phase 4 정책 생성기 단위 테스트.
 * gateway / retrieval 를 목으로 대체해 결정론적 경로를 검증한다.
 */

jest.mock('@/lib/llm/gateway', () => ({
  llmChat: jest.fn(),
}));
jest.mock('@/lib/grc/hybrid-retrieval', () => ({
  retrieveControlsHybrid: jest.fn(),
}));

import { llmChat } from '@/lib/llm/gateway';
import { retrieveControlsHybrid } from '@/lib/grc/hybrid-retrieval';
import {
  normalizeCompanyProfile,
  renderPolicyTemplate,
  isPolicyType,
  POLICY_TYPES,
} from '@/lib/grc/policy/templates';
import { generatePolicy, stripCodeFences } from '@/lib/grc/policy/generate';

const mockedLlmChat = llmChat as jest.Mock;
const mockedRetrieve = retrieveControlsHybrid as jest.Mock;

beforeEach(() => jest.clearAllMocks());

const FULL_PROFILE = {
  companyName: '테스트주식회사',
  industry: '전자상거래',
  employeeCount: 350,
  ceoName: '김대표',
  cloudStack: ['AWS', 'PostgreSQL'],
  tools: ['Slack', 'Jira', '자체 정산시스템'],
  dataCategories: ['회원정보', '결제정보'],
  environment: 'hybrid' as const,
};

describe('normalizeCompanyProfile', () => {
  test('companyName 없으면 null', () => {
    expect(normalizeCompanyProfile({})).toBeNull();
    expect(normalizeCompanyProfile({ companyName: '   ' })).toBeNull();
  });

  test('슬러그/공백 정규화, 배열 중복 제거, environment 화이트리스트', () => {
    const p = normalizeCompanyProfile({
      ...FULL_PROFILE,
      cloudStack: ['AWS', 'aws', '  ', 'PostgreSQL'],
      environment: 'invalid-env',
    });
    expect(p).not.toBeNull();
    expect(p!.cloudStack).toEqual(['AWS', 'PostgreSQL']);
    expect(p!.environment).toBe('hybrid');
    expect(p!.employeeCount).toBe(350);
  });

  test('배열 길이/항목 수 상한 적용', () => {
    const p = normalizeCompanyProfile({
      ...FULL_PROFILE,
      tools: Array.from({ length: 50 }, (_, i) => `tool${i}`),
    });
    expect(p!.tools.length).toBe(30);
  });
});

describe('isPolicyType', () => {
  test('허용된 policyType만 true', () => {
    expect(isPolicyType('isms-policy')).toBe(true);
    expect(isPolicyType('privacy-policy')).toBe(true);
    expect(isPolicyType('internal-mgmt-plan')).toBe(true);
    expect(isPolicyType('admin-policy')).toBe(false);
    expect(isPolicyType(42)).toBe(false);
  });
});

describe('renderPolicyTemplate', () => {
  const grounded = [
    { controlCode: '2.5.1', title: '사용자 식별 및 인증' },
    { controlCode: '1.1.1', title: '경영진의 참여' },
  ];

  test('회사명/섹션/근거 통제항목을 포함한 마크다운 생성', () => {
    const md = renderPolicyTemplate('isms-policy', normalizeCompanyProfile(FULL_PROFILE)!, grounded);
    expect(md).toContain('테스트주식회사');
    expect(md).toContain(POLICY_TYPES['isms-policy'].sections[0]);
    expect(md).toContain('2.5.1');
    expect(md).toContain('1.1.1');
    expect(md).toContain('초안');
  });

  test('근거 없으면 관련 통제항목 섹션 생략', () => {
    const md = renderPolicyTemplate('privacy-policy', normalizeCompanyProfile(FULL_PROFILE)!, []);
    expect(md).not.toContain('관련 ISMS-P 통제항목');
  });
});

describe('stripCodeFences', () => {
  test('코드펜스로 감싼 마크다운을 벗겨낸다', () => {
    expect(stripCodeFences('```markdown\n# 제목\n본문\n```')).toBe('# 제목\n본문');
    expect(stripCodeFences('# 제목\n본문')).toBe('# 제목\n본문');
  });
});

describe('generatePolicy', () => {
  test('LLM 실패(source=none) 시 결정론적 템플릿 폴백 + 근거 코드 포함', async () => {
    mockedRetrieve.mockResolvedValue([
      { code: '2.5.1', title: '사용자 식별 및 인증', score: 10, matchedTokens: [] },
    ]);
    mockedLlmChat.mockResolvedValue({ text: null, source: 'none', piiMasked: false, attempts: 0 });

    const result = await generatePolicy({
      policyType: 'isms-policy',
      profile: normalizeCompanyProfile(FULL_PROFILE)!,
      userId: 'u1',
    });

    expect(result.source).toBe('fallback');
    expect(result.markdown).toContain('테스트주식회사');
    expect(result.markdown).toContain('2.5.1');
    expect(result.groundedControls).toHaveLength(1);
  });

  test('LLM 성공 시 생성 마크다운과 근거 목록 반환 (코드펜스 제거)', async () => {
    mockedRetrieve.mockResolvedValue([{ code: '1.1.1', title: '경영진의 참여', score: 5, matchedTokens: [] }]);
    mockedLlmChat.mockResolvedValue({
      text: '```markdown\n# 테스트주식회사 정보보호정책서\n## 1. 목적\n...\n```',
      source: 'gemini',
      piiMasked: false,
      attempts: 1,
    });

    const result = await generatePolicy({
      policyType: 'isms-policy',
      profile: normalizeCompanyProfile(FULL_PROFILE)!,
    });

    expect(result.source).toBe('gemini');
    expect(result.markdown.startsWith('# 테스트주식회사')).toBe(true);
    expect(result.markdown).not.toContain('```');
    expect(result.groundedControls[0].controlCode).toBe('1.1.1');
  });

  test('retrieval 실패해도 생성은 계속된다 (근거 빈 목록)', async () => {
    mockedRetrieve.mockRejectedValue(new Error('db down'));
    mockedLlmChat.mockResolvedValue({ text: null, source: 'none', piiMasked: false, attempts: 0 });

    const result = await generatePolicy({
      policyType: 'privacy-policy',
      profile: normalizeCompanyProfile(FULL_PROFILE)!,
    });

    expect(result.source).toBe('fallback');
    expect(result.groundedControls).toEqual([]);
  });
});

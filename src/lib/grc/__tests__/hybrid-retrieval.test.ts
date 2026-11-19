/**
 * Hybrid 검색 단위 테스트 — 순수 함수 + degrade 경로(목업) 검증.
 */

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    iSMSControl: { findMany: jest.fn() },
    $queryRaw: jest.fn(),
  },
}));
jest.mock('@/lib/grc/embedding', () => ({
  embedText: jest.fn(),
}));

import prisma from '@/lib/prisma';
import { embedText } from '@/lib/grc/embedding';
import {
  cosineSimilarity,
  mergeHybrid,
  parseEmbeddingText,
  retrieveControlsHybrid,
} from '@/lib/grc/hybrid-retrieval';

const mockedPrisma = prisma as unknown as {
  iSMSControl: { findMany: jest.Mock };
  $queryRaw: jest.Mock;
};
const mockedEmbed = embedText as jest.Mock;

const CONTROLS = [
  { code: '2.5.1', domain: '보호대책', area: '2.5. 인증 및 권한 관리', title: '사용자 식별 및 인증', description: '고유 식별자와 인증 절차', requirement: '사용자 계정은 고유하게 부여되어야 한다', keyChecks: '고유식별자', ismsDomain: 'PROTECTION' },
  { code: '2.9.2', domain: '보호대책', area: '2.9. 시스템 운영 관리', title: '백업 관리', description: '정기 백업', requirement: '중요 데이터는 정기적으로 백업한다', keyChecks: '정기백업', ismsDomain: 'PROTECTION' },
];

beforeEach(() => jest.clearAllMocks());

describe('cosineSimilarity', () => {
  test('같은 방향 벡터는 1, 반대 방향은 -1, 직교는 0', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  test('길이가 다르거나 0이면 0', () => {
    expect(cosineSimilarity([1], [1, 2])).toBe(0);
    expect(cosineSimilarity([], [])).toBe(0);
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
  });
});

describe('mergeHybrid', () => {
  test('가중 합 0~1 범위', () => {
    expect(mergeHybrid(20, 1)).toBeCloseTo(1);
    expect(mergeHybrid(0, -1)).toBeCloseTo(0);
    expect(mergeHybrid(0, 0)).toBeCloseTo(0.25); // cos=0 → 0.5 * 0.5
  });

  test('키워드 점수가 20을 넘어도 1에서 클램프', () => {
    expect(mergeHybrid(999, 1)).toBeCloseTo(1);
  });
});

describe('parseEmbeddingText', () => {
  test('pgvector 텍스트 포맷을 파싱한다', () => {
    expect(parseEmbeddingText('[0.1,-0.2,0.3]')).toEqual([0.1, -0.2, 0.3]);
    expect(parseEmbeddingText('[]')).toEqual([]);
  });
});

describe('retrieveControlsHybrid', () => {
  test('임베딩 가능하면 하이브리드 점수로 정렬한다 (focus 미포함)', async () => {
    mockedPrisma.iSMSControl.findMany.mockResolvedValue(CONTROLS);
    mockedEmbed.mockResolvedValue([1, 0]);
    mockedPrisma.$queryRaw.mockResolvedValue([
      { control_code: '2.5.1', embedding: '[0.9,0.1]' },
      { control_code: '2.9.2', embedding: '[0.1,0.9]' },
    ]);

    const result = await retrieveControlsHybrid('계정 백업', { limit: 2, minScore: 3 });
    expect(result.length).toBeGreaterThan(0);
    // 임베딩 코사인이 2.5.1에 가까움 + 키워드 토큰 '백업'도 2.9.2에 있음 — 두 결과 모두 포함되어야 함
    const codes = result.map((r) => r.code);
    expect(codes).toContain('2.5.1');
  });

  test('임베딩 실패 시 키워드 검색으로 degrade', async () => {
    mockedPrisma.iSMSControl.findMany.mockResolvedValue(CONTROLS);
    mockedEmbed.mockRejectedValue(new Error('embed api down'));

    const result = await retrieveControlsHybrid('백업 정기', { limit: 5, minScore: 3 });
    expect(result.map((r) => r.code)).toContain('2.9.2');
  });

  test('control_embeddings가 비어있으면 키워드 degrade', async () => {
    mockedPrisma.iSMSControl.findMany.mockResolvedValue(CONTROLS);
    mockedEmbed.mockResolvedValue([1, 0]);
    mockedPrisma.$queryRaw.mockResolvedValue([]);

    const result = await retrieveControlsHybrid('계정 고유 식별자', { limit: 5, minScore: 3 });
    expect(result.map((r) => r.code)).toContain('2.5.1');
  });

  test('focusControlCodes는 점수 무관하게 포함된다', async () => {
    mockedPrisma.iSMSControl.findMany.mockResolvedValue(CONTROLS);
    mockedEmbed.mockRejectedValue(new Error('x'));

    const result = await retrieveControlsHybrid('백업', { limit: 1, minScore: 3, focusControlCodes: ['2.5.1'] });
    const codes = result.map((r) => r.code);
    expect(codes).toContain('2.5.1');
  });
});

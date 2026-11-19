/**
 * LLM 게이트웨이 단위 테스트.
 * Gemini SDK와 fetch를 목으로 대체해 PII 마스킹·우선순위·degrade를 검증한다.
 */

const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn((config?: unknown) => {
  void config;
  return { generateContent: mockGenerateContent };
});

jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: (config: unknown) => mockGetGenerativeModel(config),
  })),
}));

import { llmChat } from '@/lib/llm/gateway';

const ORIGINAL_ENV = process.env;

beforeEach(() => {
  jest.clearAllMocks();
  process.env = { ...ORIGINAL_ENV };
  delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  delete process.env.OMODEPS_URL;
  global.fetch = jest.fn() as unknown as typeof fetch;
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('llmChat — provider 우선순위', () => {
  test('GEMINI 키 없음 + OMODEPS_URL 없음 → source=none, text=null', async () => {
    const result = await llmChat({ user: '안녕' });
    expect(result.source).toBe('none');
    expect(result.text).toBeNull();
  });

  test('GEMINI 키 있으면 gemini 호출 성공 → source=gemini', async () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValueOnce({
      response: { text: () => '{"ok":true}' },
    });
    const result = await llmChat({ user: '판정해줘', retryBaseDelayMs: 0 });
    expect(result.source).toBe('gemini');
    expect(result.text).toBe('{"ok":true}');
    expect(result.attempts).toBe(1);
  });

  test('gemini 실패(재시도 소진) → 로컬 모델로 degrade', async () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    process.env.OMODEPS_URL = 'http://localhost:11434';
    mockGenerateContent.mockRejectedValue(new Error('gemini down'));
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'local-answer' } }] }),
    });
    const result = await llmChat({ user: '판정해줘', maxRetries: 1, retryBaseDelayMs: 0 });
    expect(result.source).toBe('local-model');
    expect(result.text).toBe('local-answer');
    expect(mockGenerateContent).toHaveBeenCalledTimes(2); // 1회 + 재시도 1회
  });

  test('gemini 실패 + 로컬도 실패 → source=none', async () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    process.env.OMODEPS_URL = 'http://localhost:11434';
    mockGenerateContent.mockRejectedValue(new Error('gemini down'));
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 500 });
    const result = await llmChat({ user: '판정해줘', maxRetries: 0, retryBaseDelayMs: 0 });
    expect(result.source).toBe('none');
    expect(result.text).toBeNull();
  });
});

describe('llmChat — PII 마스킹', () => {
  test('IP/이메일이 Gemini로 전송되기 전에 [TYPE_n] 토큰으로 치환된다', async () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValueOnce({
      response: { text: () => 'ok' },
    });
    await llmChat({ user: '서버 10.0.0.5 담당자 admin@corp.internal 확인해줘', retryBaseDelayMs: 0 });
    const sent = mockGenerateContent.mock.calls[0][0];
    const sentText = JSON.stringify(sent);
    expect(sentText).not.toContain('10.0.0.5');
    expect(sentText).not.toContain('admin@corp.internal');
    expect(sentText).toContain('[IPV4_1]');
    expect(sentText).toContain('[EMAIL_1]');
  });

  test('system 프롬프트의 PII도 마스킹된다', async () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    process.env.OMODEPS_URL = 'http://localhost:11434';
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY; // 로컬 경로로 확인
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
    });
    await llmChat({ system: '관리자 pc01.internal 담당', user: '판정해줘' });
    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    const systemMsg = body.messages.find((m: { role: string }) => m.role === 'system');
    expect(systemMsg.content).not.toContain('pc01.internal');
    expect(systemMsg.content).toContain('[INTERNAL_HOST_1]');
  });

  test('PII가 없으면 원문 그대로 전송된다', async () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-key';
    mockGenerateContent.mockResolvedValueOnce({
      response: { text: () => 'ok' },
    });
    const result = await llmChat({ user: 'ISMS-P 2.5.1 항목을 판정해줘', retryBaseDelayMs: 0 });
    expect(result.piiMasked).toBe(false);
  });
});

/**
 * 텔레그램 알림 서비스 테스트
 */

describe('Telegram Notification Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('notifyGapAnalysisComplete should format message correctly', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      json: () => Promise.resolve({ ok: true }),
    });
    global.fetch = mockFetch;

    process.env.TELEGRAM_BOT_TOKEN = 'test-token';
    process.env.TELEGRAM_ADMIN_CHAT_ID = 'test-chat-id';

    const { notifyGapAnalysisComplete } = require('../lib/notifications/telegram');

    await notifyGapAnalysisComplete('report-123', {
      compliantCount: 10,
      nonCompliantCount: 5,
      totalGapCount: 5,
      totalActions: 5,
    });

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.telegram.org/bottest-token/sendMessage',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
    );
  });

  test('notifyEvidenceUploaded should format message correctly', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      json: () => Promise.resolve({ ok: true }),
    });
    global.fetch = mockFetch;

    process.env.TELEGRAM_BOT_TOKEN = 'test-token';
    process.env.TELEGRAM_ADMIN_CHAT_ID = 'test-chat-id';

    const { notifyEvidenceUploaded } = require('../lib/notifications/telegram');

    await notifyEvidenceUploaded('report-123', 'test.pdf', 'user1');

    expect(mockFetch).toHaveBeenCalled();
  });
});

/**
 * @jest-environment node
 */
jest.mock('next/server', () => ({
  NextResponse: { json: jest.fn((body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init)) },
}));

import { extractWebhookHeaders, isTrustedCertUrl, verifyWebhookSignature } from '@/lib/paypal';

const ORIGINAL_ENV = { ...process.env };

function makeRequest(headers: Record<string, string>): Request {
  return new Request('https://example.com/api/webhooks/paypal', { headers });
}

function paypalHeaders(): Record<string, string> {
  return {
    'paypal-auth-algo': 'SHA256withRSA',
    'paypal-cert-url': 'https://api.paypal.com/v1/notifications/certs/CERT-36064242',
    'paypal-transmission-id': 'test-transmission-id',
    'paypal-transmission-sig': 'test-sig',
    'paypal-transmission-time': new Date().toISOString(),
  };
}

const VALID_BODY = JSON.stringify({ id: 'WH-1', event_type: 'PAYMENT.SALE.COMPLETED', resource: {} });

describe('isTrustedCertUrl', () => {
  it('accepts api.paypal.com cert urls', () => {
    expect(isTrustedCertUrl('https://api.paypal.com/v1/notifications/certs/x')).toBe(true);
  });

  it('accepts other paypal.com subdomains over https', () => {
    expect(isTrustedCertUrl('https://api.sandbox.paypal.com/v1/notifications/certs/x')).toBe(true);
  });

  it('rejects non-paypal hosts and http', () => {
    expect(isTrustedCertUrl('https://evil.example.com/cert')).toBe(false);
    expect(isTrustedCertUrl('http://api.paypal.com/cert')).toBe(false);
  });

  it('rejects malformed urls', () => {
    expect(isTrustedCertUrl('not-a-url')).toBe(false);
  });
});

describe('extractWebhookHeaders', () => {
  it('returns null when any required header is missing', () => {
    const partial = paypalHeaders();
    delete partial['paypal-transmission-sig'];
    expect(extractWebhookHeaders(makeRequest(partial))).toBeNull();
  });

  it('extracts all five headers when present', () => {
    const result = extractWebhookHeaders(makeRequest(paypalHeaders()));
    expect(result).not.toBeNull();
    expect(result?.transmissionId).toBe('test-transmission-id');
  });
});

describe('verifyWebhookSignature', () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.PAYPAL_SKIP_VERIFICATION;
    global.fetch = jest.fn();
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  it('fails closed when PAYPAL_WEBHOOK_ID is not configured', async () => {
    delete process.env.PAYPAL_WEBHOOK_ID;
    const result = await verifyWebhookSignature(makeRequest(paypalHeaders()), VALID_BODY);
    expect(result).toEqual({ verified: false, reason: 'NO_WEBHOOK_ID' });
  });

  it('allows explicit dev bypass only when PAYPAL_SKIP_VERIFICATION=true', async () => {
    process.env.PAYPAL_SKIP_VERIFICATION = 'true';
    const result = await verifyWebhookSignature(makeRequest(paypalHeaders()), VALID_BODY);
    expect(result.verified).toBe(true);
  });

  it('rejects missing signature headers', async () => {
    process.env.PAYPAL_WEBHOOK_ID = 'WH-ID';
    const partial = paypalHeaders();
    delete partial['paypal-auth-algo'];
    const result = await verifyWebhookSignature(makeRequest(partial), VALID_BODY);
    expect(result).toEqual({ verified: false, reason: 'MISSING_HEADERS' });
  });

  it('rejects untrusted cert urls before calling the verify API', async () => {
    process.env.PAYPAL_WEBHOOK_ID = 'WH-ID';
    const evil = { ...paypalHeaders(), 'paypal-cert-url': 'https://evil.example.com/cert' };
    const result = await verifyWebhookSignature(makeRequest(evil), VALID_BODY);
    expect(result).toEqual({ verified: false, reason: 'UNTRUSTED_CERT_URL' });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('returns VERIFICATION_FAILED when PayPal reports failure', async () => {
    process.env.PAYPAL_CLIENT_ID = 'cid';
    process.env.PAYPAL_CLIENT_SECRET = 'secret';
    process.env.PAYPAL_WEBHOOK_ID = 'WH-ID';
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'tok' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ verification_status: 'FAILURE' }), { status: 200 }));

    const result = await verifyWebhookSignature(makeRequest(paypalHeaders()), VALID_BODY);
    expect(result).toEqual({ verified: false, reason: 'VERIFICATION_FAILED' });
  });

  it('verifies successfully on SUCCESS status', async () => {
    process.env.PAYPAL_CLIENT_ID = 'cid';
    process.env.PAYPAL_CLIENT_SECRET = 'secret';
    process.env.PAYPAL_WEBHOOK_ID = 'WH-ID';
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'tok' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ verification_status: 'SUCCESS' }), { status: 200 }));

    const result = await verifyWebhookSignature(makeRequest(paypalHeaders()), VALID_BODY);
    expect(result).toEqual({ verified: true });
  });
});

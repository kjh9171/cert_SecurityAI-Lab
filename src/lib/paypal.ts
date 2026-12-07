const SANDBOX_BASE_URL = 'https://api-m.sandbox.paypal.com';
const LIVE_BASE_URL = 'https://api-m.paypal.com';
const ALLOWED_CERT_HOST_SUFFIX = '.paypal.com';

export function getPayPalBaseUrl(): string {
  return process.env.PAYPAL_MODE === 'sandbox' ? SANDBOX_BASE_URL : LIVE_BASE_URL;
}

export interface PayPalWebhookHeaders {
  authAlgo: string;
  certUrl: string;
  transmissionId: string;
  transmissionSig: string;
  transmissionTime: string;
}

export function extractWebhookHeaders(req: Request): PayPalWebhookHeaders | null {
  const authAlgo = req.headers.get('paypal-auth-algo');
  const certUrl = req.headers.get('paypal-cert-url');
  const transmissionId = req.headers.get('paypal-transmission-id');
  const transmissionSig = req.headers.get('paypal-transmission-sig');
  const transmissionTime = req.headers.get('paypal-transmission-time');

  if (!authAlgo || !certUrl || !transmissionId || !transmissionSig || !transmissionTime) {
    return null;
  }
  return { authAlgo, certUrl, transmissionId, transmissionSig, transmissionTime };
}

/**
 * 인증서 URL이 PayPal 도메인에서 발급되었는지 검증한다.
 * verify-webhook-signature API가 실제 서명 대조를 수행하지만,
 * 변조된 cert_url로의 불필요한 API 호출 자체를 차단하는 1차 방어선이다.
 */
export function isTrustedCertUrl(certUrl: string): boolean {
  try {
    const url = new URL(certUrl);
    if (url.protocol !== 'https:') return false;
    return url.hostname === 'api.paypal.com'
      || url.hostname.endsWith(ALLOWED_CERT_HOST_SUFFIX);
  } catch {
    return false;
  }
}

export async function getPayPalAccessToken(): Promise<string | null> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

export type WebhookVerificationResult =
  | { verified: true }
  | { verified: false; reason: 'NO_WEBHOOK_ID' | 'MISSING_HEADERS' | 'UNTRUSTED_CERT_URL' | 'NO_ACCESS_TOKEN' | 'VERIFICATION_FAILED' | 'VERIFY_API_ERROR' };

/**
 * PayPal 웹훅 서명을 검증한다. 결제 무결성이 관련된 만큼 항상 fail-closed:
 * 설정 누락·헤더 누락·API 오류 시 모두 거부. 로컬 개발 시에만
 * PAYPAL_SKIP_VERIFICATION=true 로 명시적 우회할 수 있다.
 */
export async function verifyWebhookSignature(
  req: Request,
  bodyText: string
): Promise<WebhookVerificationResult> {
  if (process.env.PAYPAL_SKIP_VERIFICATION === 'true') {
    console.warn('[PayPal] 서명 검증 우회 활성화됨(PAYPAL_SKIP_VERIFICATION=true) — 프로덕션 사용 금지');
    return { verified: true };
  }

  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    return { verified: false, reason: 'NO_WEBHOOK_ID' };
  }

  const headers = extractWebhookHeaders(req);
  if (!headers) {
    return { verified: false, reason: 'MISSING_HEADERS' };
  }

  if (!isTrustedCertUrl(headers.certUrl)) {
    return { verified: false, reason: 'UNTRUSTED_CERT_URL' };
  }

  let parsedEvent: unknown;
  try {
    parsedEvent = JSON.parse(bodyText);
  } catch {
    return { verified: false, reason: 'VERIFY_API_ERROR' };
  }

  const accessToken = await getPayPalAccessToken();
  if (!accessToken) {
    return { verified: false, reason: 'NO_ACCESS_TOKEN' };
  }

  try {
    const res = await fetch(`${getPayPalBaseUrl()}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        auth_algo: headers.authAlgo,
        cert_url: headers.certUrl,
        transmission_id: headers.transmissionId,
        transmission_sig: headers.transmissionSig,
        transmission_time: headers.transmissionTime,
        webhook_id: webhookId,
        webhook_event: parsedEvent,
      }),
    });

    if (!res.ok) {
      console.error('[PayPal] verify-webhook-signature HTTP 오류:', res.status);
      return { verified: false, reason: 'VERIFY_API_ERROR' };
    }

    const result = (await res.json()) as { verification_status?: string };
    if (result.verification_status === 'SUCCESS') {
      return { verified: true };
    }
    console.warn('[PayPal] 서명 검증 실패:', result.verification_status ?? 'UNKNOWN');
    return { verified: false, reason: 'VERIFICATION_FAILED' };
  } catch (err) {
    console.error('[PayPal] 서명 검증 API 예외:', err);
    return { verified: false, reason: 'VERIFY_API_ERROR' };
  }
}

export type CaptureVerificationResult =
  | { verified: true; amount: number; currency: string; status: string }
  | { verified: false; reason: 'NO_ACCESS_TOKEN' | 'NOT_FOUND' | 'NOT_COMPLETED' | 'API_ERROR' };

interface PayPalCaptureParts {
  baseUrl: string;
  path: string;
}

/**
 * 사용자가 제출한 PayPal 거래 ID(캡처/세일 ID)를 서버에서 직접 조회해 검증한다.
 * 결제 무결성을 위해 관리자 승인 전에 이 검증을 통과해야 한다.
 * - v2 captures API 를 우선 시도하고, 실패 시 v1 sale API 로 폴백한다.
 */
export async function verifyCapture(paymentId: string): Promise<CaptureVerificationResult> {
  const accessToken = await getPayPalAccessToken();
  if (!accessToken) return { verified: false, reason: 'NO_ACCESS_TOKEN' };

  const baseUrl = getPayPalBaseUrl();
  const candidates: PayPalCaptureParts[] = [
    { baseUrl, path: `/v2/payments/captures/${encodeURIComponent(paymentId)}` },
    { baseUrl, path: `/v1/payments/sale/${encodeURIComponent(paymentId)}` },
  ];

  for (const { baseUrl: base, path } of candidates) {
    try {
      const res = await fetch(`${base}${path}`, {
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      if (res.status === 404) continue;
      if (!res.ok) continue;

      const data = (await res.json()) as {
        state?: string;
        status?: string;
        amount?: { total?: string; value?: string; currency?: string; currency_code?: string };
      };

      const rawState = (data.state ?? data.status ?? '').toUpperCase();
      const amount = parseFloat(data.amount?.total ?? data.amount?.value ?? '0');
      const currency = data.amount?.currency ?? data.amount?.currency_code ?? 'USD';

      if (rawState !== 'COMPLETED') {
        return { verified: false, reason: 'NOT_COMPLETED' };
      }
      return { verified: true, amount, currency, status: rawState };
    } catch (err) {
      console.error('[PayPal] verifyCapture 예외:', err);
      // try next candidate
    }
  }

  return { verified: false, reason: 'NOT_FOUND' };
}


export type CreateOrderResult =
  | { ok: true; orderId: string; approveUrl: string }
  | { ok: false; reason: 'NO_ACCESS_TOKEN' | 'NO_AMOUNT' | 'API_ERROR' };

export interface CreateOrderInput {
  userId: string;
  plan: 'PRO' | 'ENTERPRISE';
  amountUsd: number;
  /** 구독 레코드 ID — custom_id에 포함하여 웹훅/캡처 시 정확히 매칭 */
  subscriptionId?: string;
  returnUrl: string;
  cancelUrl: string;
}

/**
 * PayPal Orders v2 주문 생성 (intent: CAPTURE).
 * - custom_id = "userId:plan[:subscriptionId]" 로 설정하여 웹훅/캡처 결과를 내부 구독과 연결한다.
 * - 성공 시 승인(approve/payer-action) URL을 반환한다.
 */
export async function createPayPalOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  if (!Number.isFinite(input.amountUsd) || input.amountUsd <= 0) {
    return { ok: false, reason: 'NO_AMOUNT' };
  }

  const accessToken = await getPayPalAccessToken();
  if (!accessToken) return { ok: false, reason: 'NO_ACCESS_TOKEN' };

  const customId = input.subscriptionId
    ? `${input.userId}:${input.plan}:${input.subscriptionId}`
    : `${input.userId}:${input.plan}`;

  try {
    const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: input.subscriptionId || input.userId,
            custom_id: customId,
            description: `CERT SecurityAI Lab ${input.plan} Plan`,
            amount: {
              currency_code: 'USD',
              value: input.amountUsd.toFixed(2),
            },
          },
        ],
        application_context: {
          brand_name: 'CERT SecurityAI Lab',
          landing_page: 'LOGIN',
          user_action: 'PAY_NOW',
          return_url: input.returnUrl,
          cancel_url: input.cancelUrl,
          shipping_preference: 'NO_SHIPPING',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('[PayPal] create order 실패:', res.status, errText);
      return { ok: false, reason: 'API_ERROR' };
    }

    const data = (await res.json()) as {
      id?: string;
      links?: Array<{ href: string; rel: string }>;
    };
    const orderId = data.id || '';
    const approveUrl =
      data.links?.find((l) => l.rel === 'approve' || l.rel === 'payer-action')?.href || '';

    if (!orderId || !approveUrl) {
      console.error('[PayPal] create order 응답에 id/approve 링크 없음:', data);
      return { ok: false, reason: 'API_ERROR' };
    }

    return { ok: true, orderId, approveUrl };
  } catch (err) {
    console.error('[PayPal] create order 예외:', err);
    return { ok: false, reason: 'API_ERROR' };
  }
}

export type CaptureOrderResult =
  | { ok: true; captureId: string; status: string; amount: number; currency: string; customId: string }
  | { ok: false; reason: 'NO_ACCESS_TOKEN' | 'NOT_COMPLETED' | 'API_ERROR' };

/**
 * 승인된 PayPal Order 캡처. (intent: CAPTURE 주문은 사용자 승인 후 캡처 필요)
 * 성공 시 캡처(거래) ID와 custom_id를 반환한다.
 */
export async function capturePayPalOrder(orderId: string): Promise<CaptureOrderResult> {
  const accessToken = await getPayPalAccessToken();
  if (!accessToken) return { ok: false, reason: 'NO_ACCESS_TOKEN' };

  try {
    const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: string;
      purchase_units?: Array<{
        custom_id?: string;
        amount?: { value?: string; currency_code?: string };
        payments?: {
          captures?: Array<{
            id?: string;
            status?: string;
            custom_id?: string;
            amount?: { value?: string; currency_code?: string };
          }>;
        };
      }>;
    };
    if (!res.ok) {
      console.error('[PayPal] capture order 실패:', res.status, JSON.stringify(data));
      return { ok: false, reason: 'API_ERROR' };
    }

    const status = String(data.status || '').toUpperCase();
    const pu = data.purchase_units?.[0];
    const capture = pu?.payments?.captures?.[0];
    const captureId = capture?.id || '';
    const captureStatus = String(capture?.status || status || '').toUpperCase();
    const amount = parseFloat(capture?.amount?.value || pu?.amount?.value || '0');
    const currency = capture?.amount?.currency_code || pu?.amount?.currency_code || 'USD';
    const customId = pu?.payments?.captures?.[0]?.custom_id || pu?.custom_id || data.purchase_units?.[0]?.custom_id || '';

    if (captureStatus !== 'COMPLETED') {
      return { ok: false, reason: 'NOT_COMPLETED' };
    }

    return { ok: true, captureId: captureId || orderId, status: captureStatus, amount, currency, customId: String(customId || '') };
  } catch (err) {
    console.error('[PayPal] capture order 예외:', err);
    return { ok: false, reason: 'API_ERROR' };
  }
}

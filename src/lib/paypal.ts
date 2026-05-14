// ============================================================
// PayPal 설정 & 액세스 토큰 유틸리티
// ============================================================

// PayPal 기본 URL
export const PAYPAL_BASE_URL = process.env.PAYPAL_MODE === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

// PayPal 액세스 토큰 발급
export async function getPayPalAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID!;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET!;

  const authBuffer = Buffer.from(`${clientId}:${clientSecret}`);
  const authorization = `Basic ${authBuffer.toString('base64')}`;

  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': authorization,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`PayPal 토큰 발급 실패: ${data.message}`);
  }

  return data.access_token;
}
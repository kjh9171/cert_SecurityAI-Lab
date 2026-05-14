const fs = require('fs');
const path = require('path');

async function getPayPalToken() {
  try {
    const envPath = path.join(__dirname, '../.env');
    if (!fs.existsSync(envPath)) {
      console.error('.env 파일을 찾을 수 없습니다.');
      return;
    }

    const env = fs.readFileSync(envPath, 'utf8');
    const client_id = env.match(/PAYPAL_CLIENT_ID=(.*)/)?.[1].trim();
    const client_secret = env.match(/PAYPAL_CLIENT_SECRET=(.*)/)?.[1].trim();
    const mode = env.match(/PAYPAL_MODE=(.*)/)?.[1].trim() || 'sandbox';

    if (!client_id || !client_secret) {
      console.error('PAYPAL_CLIENT_ID 또는 PAYPAL_CLIENT_SECRET이 .env에 없습니다.');
      return;
    }

    console.log(`[${mode.toUpperCase()}] 모드로 토큰 발급을 시도합니다...`);

    const url = mode === 'live' ? 'https://api-m.paypal.com/v1/oauth2/token' : 'https://api-m.sandbox.paypal.com/v1/oauth2/token';
    const auth = Buffer.from(`${client_id}:${client_secret}`).toString('base64');

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials'
    });

    const data = await response.json();

    if (data.access_token) {
      console.log('\n✅ 토큰 발급 성공!');
      console.log('--------------------------------------------------');
      console.log(`ACCESS_TOKEN: ${data.access_token}`);
      console.log('--------------------------------------------------');
      console.log('\n위 토큰을 MCP 설정 파일의 PAYPAL_ACCESS_TOKEN 항목에 붙여넣으세요.');
    } else {
      console.log('\n❌ 발급 실패:', data.error_description || data.error);
    }
  } catch (err) {
    console.error('에러 발생:', err.message);
  }
}

getPayPalToken();

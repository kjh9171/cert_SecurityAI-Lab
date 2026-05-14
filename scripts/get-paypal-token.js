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
    
    // 더 엄격한 정규식 사용 (줄바꿈 문자 등 제거)
    const getVal = (key) => {
      const match = env.match(new RegExp(`${key}=(.*)`));
      return match ? match[1].replace(/[\r\n]/g, '').trim() : null;
    };

    const client_id = getVal('PAYPAL_CLIENT_ID');
    const client_secret = getVal('PAYPAL_CLIENT_SECRET');

    if (!client_id || !client_secret) {
      console.error('PAYPAL_CLIENT_ID 또는 PAYPAL_CLIENT_SECRET이 .env에 없습니다.');
      return;
    }

    console.log('--------------------------------------------------');
    console.log(`📊 디버깅 정보:`);
    console.log(`- ID 길이: ${client_id.length}자`);
    console.log(`- Secret 길이: ${client_secret.length}자`);
    console.log('--------------------------------------------------');

    const auth = Buffer.from(`${client_id}:${client_secret}`).toString('base64');
    
    console.log('🔍 Sandbox/Live 동시 테스트 시작...');

    const environments = [
      { name: 'LIVE', url: 'https://api-m.paypal.com/v1/oauth2/token' },
      { name: 'SANDBOX', url: 'https://api-m.sandbox.paypal.com/v1/oauth2/token' }
    ];

    for (const envInfo of environments) {
      try {
        const response = await fetch(envInfo.url, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: 'grant_type=client_credentials'
        });

        const data = await response.json();

        if (data.access_token) {
          console.log(`✅ [${envInfo.name}] 발급 성공!`);
          
          // .env 파일 업데이트
          let updatedEnv = env;
          const tokenKey = 'PAYPAL_ACCESS_TOKEN';
          if (env.includes(tokenKey)) {
            updatedEnv = env.replace(new RegExp(`${tokenKey}=.*`), `${tokenKey}=${data.access_token}`);
          } else {
            updatedEnv += `\n${tokenKey}=${data.access_token}`;
          }
          fs.writeFileSync(envPath, updatedEnv);
          console.log(`📝 .env 파일에 ${tokenKey}이(가) 업데이트되었습니다.`);

          console.log(`\nACCESS_TOKEN:\n${data.access_token}\n`);
          console.log('--------------------------------------------------');
          return;
        } else {
          console.log(`❌ [${envInfo.name}] 실패: ${data.error_description || data.error}`);
        }
      } catch (e) {
        console.log(`⚠️ [${envInfo.name}] 연결 오류: ${e.message}`);
      }
    }
    console.log('--------------------------------------------------');
  } catch (err) {
    console.error('에러 발생:', err.message);
  }
}

getPayPalToken();



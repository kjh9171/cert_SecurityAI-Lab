import dotenv from 'dotenv';
import { serve } from '@hono/node-server';

// 루트 .env 를 사용한다 (server/.env 가 있으면 그것을 우선).
dotenv.config({ path: '../.env' });
dotenv.config();

async function main() {
  // dotenv 설정 이후에 앱 모듈을 로드해야 Prisma 가 DATABASE_URL 을 읽을 수 있다.
  const { default: app } = await import('./index.js');
  const port = Number(process.env.PORT || 3003);
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`[server] listening on http://localhost:${info.port}`);
  });
}

void main();

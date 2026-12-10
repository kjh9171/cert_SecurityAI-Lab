import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webRoot, '..');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, repoRoot, '');

  // Next 시절과 동일하게 process.env 객체를 주입한다.
  // (NEXT_PUBLIC_* 만 노출, 그 외 서버 시크릿은 브라우저 번들에 포함되지 않음)
  const publicEnv: Record<string, string> = { NODE_ENV: mode };
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith('NEXT_PUBLIC_')) publicEnv[key] = value;
  }
  const defines: Record<string, string> = {
    'process.env': JSON.stringify(publicEnv),
  };

  return {
    base: process.env.VITE_BASE || '/',
    plugins: [react()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: [
        { find: /^@\/(.*)$/, replacement: path.join(repoRoot, 'src', '$1') },
      ],
    },
    define: defines,
    server: {
      port: 3002,
      fs: {
        allow: [repoRoot],
      },
      proxy: {
        '/api': {
          target: env.API_PROXY_TARGET || 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: true,
      // PDF/rich-text/차트 청크는 지연 로딩되므로 경고 임계값을 700KB로 둔다.
      chunkSizeWarningLimit: 700,
    },
  };
});

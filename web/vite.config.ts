import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webRoot, '..');
const shim = (name: string) => path.join(webRoot, 'src', 'shims', name);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, repoRoot, '');

  // NEXT_PUBLIC_* 값을 기존 Next 코드와 동일하게 process.env 로 노출한다.
  const defines: Record<string, string> = {
    'process.env.NODE_ENV': JSON.stringify(mode),
  };
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith('NEXT_PUBLIC_')) {
      defines[`process.env.${key}`] = JSON.stringify(value);
    }
  }

  return {
    base: process.env.VITE_BASE || '/',
    plugins: [react()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: [
        { find: /^next\/link$/, replacement: shim('next-link.tsx') },
        { find: /^next\/navigation$/, replacement: shim('next-navigation.ts') },
        { find: /^next\/auth\/react$/, replacement: shim('next-auth-react.tsx') },
        { find: /^next-auth\/react$/, replacement: shim('next-auth-react.tsx') },
        { find: /^next\/dynamic$/, replacement: shim('next-dynamic.tsx') },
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
    },
  };
});

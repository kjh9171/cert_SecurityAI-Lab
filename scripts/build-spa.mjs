#!/usr/bin/env node
/**
 * Vite SPA 를 /spa 하위 경로로 빌드해 Next 의 public/spa 에 복사한다.
 * → 하나의 Vercel 배포에서 SPA(/spa)와 API(/api)가 같은 도메인을 사용한다.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();
// 에셋은 /spa/assets 에 두고, 라우터는 루트(/)에서 서빙한다.
const env = { ...process.env, VITE_BASE: '/spa/', VITE_ROUTER_BASE: '' };

const result = spawnSync('npm', ['--prefix', 'web', 'run', 'build'], {
  cwd: repoRoot,
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.status !== 0) process.exit(result.status ?? 1);

const src = path.join(repoRoot, 'web', 'dist');
const dest = path.join(repoRoot, 'public', 'spa');
rmSync(dest, { recursive: true, force: true });
cpSync(src, dest, { recursive: true });
console.log('[build-spa] copied web/dist -> public/spa');

/**
 * Neon DB 재설계 + KISA 시드 일괄 실행 스크립트 (DESTRUCTIVE)
 *
 * ─────────────────────────────────────────────────────────────
 *  ⚠️  DANGER ZONE — 이 스크립트는 운영 DB의 모든 데이터를 삭제합니다.
 * ─────────────────────────────────────────────────────────────
 *
 *  사용 전 필수 확인:
 *  1. .env 의 DATABASE_URL 이 올바른 대상(스테이징/프로덕션)을 가리키는지
 *  2. 백업 디렉토리 (./backups/YYYYMMDD_HHMMSS/) 에 여유 공간이 있는지
 *  3. 관리자 계정(gimjonghwan319@gmail.com) 자격 증명을 알고 있는지
 *     (스크립트는 기존 관리자를 보존하려고 시도하지만, 전체 DROP 후에는
 *      npm run seed:admin 으로 재생성해야 함)
 *
 *  실행:
 *      npx tsx scripts/backup-and-reset-neon.ts --confirm
 *
 *  옵션:
 *      --confirm        실제 파괴 작업 진행 (없으면 dry-run)
 *      --skip-backup    백업 생략 (권장하지 않음)
 *      --skip-seeds     시드 스크립트 실행 생략
 *      --keep-public    public 스키마는 유지하고 테이블만 TRUNCATE
 *                       (CASCADE 옵션으로 FK 순서 무시)
 *
 *  작업 순서:
 *      1. DATABASE_URL 유효성 + 연결 확인
 *      2. (옵션) pg_dump 로 전체 DB 백업
 *      3. (옵션) 백업 파일 검증
 *      4. public 스키마 DROP + CREATE (또는 TRUNCATE CASCADE)
 *      5. prisma db push 로 새 스키마 적용
 *      6. seed:admin / seed:compliance / seed:vuln-mappings / seed:scripts / seed:kisa-controls 순차 실행
 *      7. 최종 검증: kisaControl 행 수 출력
 *
 *  비상 복구:
 *      pg_dump 백업이 있다면, 새 DB 에 복원 가능.
 *      psql $DATABASE_URL < backups/YYYYMMDD_HHMMSS/full.sql
 */

import { execSync } from 'child_process';
import { existsSync, mkdirSync, statSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';

// ── 인자 파싱 ────────────────────────────────────────────────────
const args = process.argv.slice(2);
const flags = {
  confirm: args.includes('--confirm'),
  skipBackup: args.includes('--skip-backup'),
  skipSeeds: args.includes('--skip-seeds'),
  keepPublic: args.includes('--keep-public'),
};

if (!flags.confirm) {
  console.log('\n┌─────────────────────────────────────────────────────────────┐');
  console.log('│  ⚠️  DRY-RUN MODE — 파괴 작업은 실행되지 않습니다.           │');
  console.log('│  실제 실행하려면 --confirm 플래그를 추가하세요.             │');
  console.log('│     npx tsx scripts/backup-and-reset-neon.ts --confirm      │');
  console.log('└─────────────────────────────────────────────────────────────┘\n');
}

console.log('[reset] Flags:', flags);

// ── 환경 변수 로드 ───────────────────────────────────────────────
const envPath = join(process.cwd(), '.env');
if (!existsSync(envPath)) {
  console.error('[reset] FATAL: .env 파일이 없습니다.');
  process.exit(1);
}
const envContent = readFileSync(envPath, 'utf-8');
const dbUrlMatch = envContent.match(/^DATABASE_URL=(.+)$/m);
if (!dbUrlMatch) {
  console.error('[reset] FATAL: .env 에 DATABASE_URL 이 없습니다.');
  process.exit(1);
}
const DATABASE_URL = dbUrlMatch[1].trim().replace(/^["']|["']$/g, '');

// DATABASE_URL 마스킹 (출력용)
const maskedUrl = DATABASE_URL.replace(/:[^:@/]+@/, ':***@');
console.log(`[reset] Target DB: ${maskedUrl}`);

// ── 연결 확인 ───────────────────────────────────────────────────
async function checkConnection(): Promise<void> {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  const res = await client.query('SELECT version() AS v, current_database() AS db, current_schema() AS schema');
  const row = res.rows[0];
  console.log(`[reset] ✓ Connected: ${row.db} (${row.v.split(',')[0]})`);
  console.log(`[reset]   Schema: ${row.schema}`);
  await client.end();
}

// ── 백업 ────────────────────────────────────────────────────────
function makeBackupDir(): string {
  const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15);
  const dir = join(process.cwd(), 'backups', ts);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runBackup(backupDir: string): void {
  const dumpFile = join(backupDir, 'full.sql');
  console.log(`[reset] pg_dump 시작 → ${dumpFile}`);
  try {
    execSync(`pg_dump "${DATABASE_URL}" --no-owner --no-acl --clean --if-exists -f "${dumpFile}"`, {
      stdio: 'inherit',
    });
  } catch (e) {
    throw new Error(`pg_dump 실패: ${(e as Error).message}. pg 클라이언트가 PATH 에 있는지 확인하세요.`);
  }
  const size = statSync(dumpFile).size;
  if (size === 0) {
    throw new Error(`백업 파일이 비어있음: ${dumpFile}`);
  }
  console.log(`[reset] ✓ Backup complete: ${(size / 1024).toFixed(1)} KB`);
}

// ── 스키마 리셋 ─────────────────────────────────────────────────
async function resetSchema(): Promise<void> {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    if (flags.keepPublic) {
      console.log('[reset] TRUNCATE CASCADE 모드 (스키마 유지)');
      const tables = await client.query<{ tablename: string }>(
        `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
      );
      const tableList = tables.rows.map((r) => `"public"."${r.tablename}"`).join(', ');
      if (tableList.length > 0) {
        await client.query(`TRUNCATE TABLE ${tableList} CASCADE`);
      }
      console.log(`[reset] ✓ Truncated ${tables.rows.length} tables`);
    } else {
      console.log('[reset] DROP SCHEMA public CASCADE');
      await client.query(`DROP SCHEMA public CASCADE`);
      await client.query(`CREATE SCHEMA public`);
      await client.query(`GRANT ALL ON SCHEMA public TO public`);
      console.log('[reset] ✓ Schema recreated');
    }
  } finally {
    await client.end();
  }
}

// ── prisma db push + 시드 ───────────────────────────────────────
function runPrismaPush(): void {
  console.log('[reset] prisma db push 실행');
  execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
  console.log('[reset] prisma generate 실행');
  execSync('npx prisma generate', { stdio: 'inherit' });
}

function runSeed(name: string): void {
  console.log(`[reset] seed:${name}`);
  execSync(`npm run seed:${name}`, { stdio: 'inherit' });
}

// ── 메인 ────────────────────────────────────────────────────────
async function main() {
  console.log('\n[reset] Step 1/6: DATABASE_URL 연결 확인');
  await checkConnection();

  let backupDir: string | null = null;
  if (!flags.skipBackup) {
    console.log('\n[reset] Step 2/6: 백업 디렉토리 생성');
    backupDir = makeBackupDir();
    if (!flags.confirm) {
      console.log(`[reset]   (DRY-RUN) 백업 경로: ${backupDir}`);
    } else {
      console.log('\n[reset] Step 3/6: pg_dump 백업 실행');
      runBackup(backupDir);
    }
  } else {
    console.log('\n[reset] Step 2/6: --skip-backup 지정됨, 백업 생략 ⚠️');
  }

  if (!flags.confirm) {
    console.log('\n[reset] DRY-RUN 종료. 실제 실행:');
    console.log('[reset]   npx tsx scripts/backup-and-reset-neon.ts --confirm');
    if (backupDir) {
      console.log(`[reset]   (백업 위치 미리 생성됨: ${backupDir})`);
    }
    return;
  }

  console.log('\n[reset] ⚠️  5초 후 DB 스키마를 리셋합니다. 중단하려면 Ctrl+C');
  await new Promise((r) => setTimeout(r, 5000));

  console.log('\n[reset] Step 4/6: 스키마 리셋');
  await resetSchema();

  console.log('\n[reset] Step 5/6: prisma db push');
  runPrismaPush();

  if (!flags.skipSeeds) {
    console.log('\n[reset] Step 6/6: 시드 스크립트 실행');
    for (const seed of ['admin', 'compliance', 'vuln-mappings', 'scripts', 'kisa-controls']) {
      runSeed(seed);
    }
  } else {
    console.log('\n[reset] Step 6/6: --skip-seeds 지정됨, 시드 생략');
  }

  // 최종 검증
  console.log('\n[reset] 최종 검증');
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  const kisaCount = await client.query<{ count: string }>('SELECT COUNT(*) FROM "kisa_controls"');
  const ismsCount = await client.query<{ count: string }>('SELECT COUNT(*) FROM "i_s_m_s_controls"');
  await client.end();
  console.log(`[reset]   kisa_controls:        ${kisaCount.rows[0].count} rows`);
  console.log(`[reset]   ISMSControl:          ${ismsCount.rows[0].count} rows`);

  console.log('\n[reset] ✅ DB 재설계 완료!');
  if (backupDir) {
    console.log(`[reset] 백업 위치: ${backupDir}`);
    console.log('[reset] 복구 방법: psql "$DATABASE_URL" < ' + join(backupDir, 'full.sql'));
  }
}

main()
  .catch((e) => {
    console.error('\n[reset] ❌ 실패:', e);
    process.exit(1);
  });

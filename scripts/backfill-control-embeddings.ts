/**
 * Phase 6 백필 — ISMS-P 통제항목 84건 임베딩 생성 (pgvector).
 *
 * - 비파괴: control_embeddings 만 upsert. ISMSControl/다른 테이블은 변경하지 않는다.
 * - 멱등: --force 없으면 이미 최신 모델로 생성된 행은 건너뛴다.
 * - 로컬 LM Studio(OMODEPS_URL) 전용 — 외부 API 전송 없음.
 *
 * 실행 (호스트):
 *   npx tsx scripts/backfill-control-embeddings.ts            # dry-run (임베딩 1건만 테스트)
 *   npx tsx scripts/backfill-control-embeddings.ts --apply    # 전체 84건 생성/갱신
 *   npx tsx scripts/backfill-control-embeddings.ts --apply --force  # 전체 강제 재생성
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const FORCE = process.argv.includes('--force');
const MODEL = process.env.OMODEPS_EMBED_MODEL ?? 'text-embedding-nomic-embed-text-v1.5';

function controlText(c: { code: string; domain: string; area: string; title: string; description: string | null; requirement: string | null; keyChecks: string | null }): string {
  return [
    `${c.code} ${c.title}`,
    `영역: ${c.domain} / ${c.area}`,
    c.requirement ? `요구사항: ${c.requirement}` : '',
    c.description ? `설명: ${c.description}` : '',
    c.keyChecks ? `점검항목: ${c.keyChecks}` : '',
  ].filter(Boolean).join('\n');
}

async function embedText(text: string): Promise<number[]> {
  const rawBase = process.env.OMODEPS_URL?.replace(/\/+$/, '').replace(/\/v1$/i, '');
  if (!rawBase) throw new Error('OMODEPS_URL is not set');
  const res = await fetch(`${rawBase}/v1/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, input: text.slice(0, 8000) }),
    signal: AbortSignal.timeout(120000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) throw new Error(`embed failed: ${res.status} ${data?.error ?? ''}`);
  return data?.data?.[0]?.embedding as number[];
}

async function main() {
  console.log(APPLY ? `🚀 APPLY — ${MODEL} 로 임베딩 생성/갱신` : '🔎 DRY-RUN — API 연결과 1건만 검증합니다 (--apply로 전체 실행)');

  const controls = await prisma.iSMSControl.findMany({
    orderBy: { order: 'asc' },
    select: { code: true, domain: true, area: true, title: true, description: true, requirement: true, keyChecks: true },
  });
  console.log(`대상 통제항목: ${controls.length}건`);

  const existing = await prisma.$queryRaw<Array<{ control_code: string; model: string }>>`
    SELECT control_code, model FROM control_embeddings
  `;
  const existingByCode = new Map(existing.map((r) => [r.control_code, r.model]));

  if (!APPLY) {
    const sample = controls[0];
    const vec = await embedText(controlText(sample));
    console.log(`✅ 샘플 임베딩 성공 — code=${sample.code} dims=${vec.length} model=${MODEL}`);
    console.log(`   이미 생성됨: ${existingByCode.size}/${controls.length}건`);
    return;
  }

  let created = 0;
  let skipped = 0;
  let failed = 0;
  for (const control of controls) {
    const currentModel = existingByCode.get(control.code);
    if (!FORCE && currentModel === MODEL) {
      skipped += 1;
      continue;
    }
    try {
      const vec = await embedText(controlText(control));
      const vectorLiteral = `[${vec.join(',')}]`;
      await prisma.$executeRaw`
        INSERT INTO control_embeddings (control_code, embedding, model, updated_at)
        VALUES (${control.code}, ${vectorLiteral}::vector, ${MODEL}, now())
        ON CONFLICT (control_code)
        DO UPDATE SET embedding = EXCLUDED.embedding, model = EXCLUDED.model, updated_at = now()
      `;
      created += 1;
      if (created % 10 === 0) console.log(`  … ${created}건 완료`);
    } catch (e) {
      failed += 1;
      console.error(`  ❌ ${control.code} 임베딩 실패:`, e instanceof Error ? e.message : e);
    }
  }

  const total = await prisma.$queryRaw<Array<{ count: bigint }>>`SELECT count(*)::bigint AS count FROM control_embeddings`;
  console.log(`\n요약: 생성/갱신 ${created} · 스킵(최신) ${skipped} · 실패 ${failed} · 테이블 총 ${total[0]?.count ?? 0}건`);
}

main()
  .catch((e) => {
    console.error('❌ 백필 실패:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

/**
 * Hybrid 검색 (Phase 6) — 키워드 + pgvector 코사인 유사도.
 *
 * 우선순위:
 *   1) control_embeddings 테이블 + OMODEPS_URL 임베딩 가능 → 하이브리드 점수
 *   2) 임베딩 불가/실패/테이블 비어있음 → 기존 키워드 검색으로 graceful degrade
 *
 * 점수 합성: merged = 0.5 * min(kw/20, 1) + 0.5 * ((cos(−1..1) + 1) / 2)
 */

import { prisma } from './prisma.js';
import { rankControls, buildExcerpt, type ControlRecord, type ScoredControl } from './retrieval.js';
import { embedText } from './embedding.js';

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function mergeHybrid(keywordScore: number, cosSim: number): number {
  const kwNorm = Math.min(Math.max(keywordScore, 0) / 20, 1);
  const clamped = Math.max(-1, Math.min(1, cosSim));
  const cosNorm = (clamped + 1) / 2;
  return 0.5 * kwNorm + 0.5 * cosNorm;
}

const HYBRID_THRESHOLD = 0.3; // merged 0~1 — 미만은 근거 부적합

interface ControlEmbeddingRow {
  control_code: string;
  embedding: string; // pgvector text format: [0.1,0.2,...]
}

export function parseEmbeddingText(raw: string): number[] {
  const trimmed = raw.trim().replace(/^\[|\]$/g, '');
  if (!trimmed) return [];
  return trimmed.split(',').map((part) => Number(part.trim()));
}

async function loadAllControls(): Promise<ControlRecord[]> {
  const master = await prisma.iSMSControl.findMany({
    select: {
      code: true,
      domain: true,
      area: true,
      title: true,
      description: true,
      requirement: true,
      keyChecks: true,
      ismsDomain: true,
    },
  });
  return master.map((m) => ({ ...m, ismsDomain: String(m.ismsDomain) }));
}

async function loadEmbeddings(): Promise<Map<string, number[]>> {
  const rows = await prisma.$queryRaw<ControlEmbeddingRow[]>`
    SELECT control_code, embedding::text AS embedding FROM control_embeddings
  `;
  const map = new Map<string, number[]>();
  for (const row of rows) {
    const vec = parseEmbeddingText(row.embedding);
    if (vec.length > 0) map.set(row.control_code, vec);
  }
  return map;
}

function normalizeFocusCodes(codes: string[]): string[] {
  return Array.from(new Set(codes.map((c) => String(c).trim()))).filter((c) => /^\d+(\.\d+)+$/.test(c));
}

export interface RetrieveHybridOptions {
  limit?: number;
  minScore?: number; // 키워드 degrade 시 사용
  focusControlCodes?: string[];
}

/** 하이브리드 근거 검색. 어떤 단계든 실패하면 키워드 검색으로 degrade한다. */
export async function retrieveControlsHybrid(
  query: string,
  { limit = 6, minScore = 3, focusControlCodes = [] }: RetrieveHybridOptions = {},
): Promise<ScoredControl[]> {
  const controls = await loadAllControls();
  if (controls.length === 0) return [];

  // 0) 키워드 점수 (임계값 없이 전부 채점)
  const keywordRanked = rankControls(controls, query, controls.length, 0);
  const keywordMap = new Map(keywordRanked.map((c) => [c.code, c]));
  const focus = normalizeFocusCodes(focusControlCodes);
  const focusSet = new Set(focus);

  try {
    const [queryVector, embeddingMap] = await Promise.all([embedText(query), loadEmbeddings()]);
    if (embeddingMap.size === 0) throw new Error('control_embeddings is empty');

    const scored = controls.map((control) => {
      const kwEntry = keywordMap.get(control.code);
      const kw = kwEntry?.score ?? 0;
      const vec = embeddingMap.get(control.code);
      const cos = vec ? cosineSimilarity(queryVector, vec) : 0;
      return {
        control,
        kw,
        cos,
        merged: mergeHybrid(kw, cos),
        matchedTokens: kwEntry?.matchedTokens ?? [],
      };
    });

    const focusedItems = scored.filter((s) => focusSet.has(s.control.code));
    const rest = scored
      .filter((s) => !focusSet.has(s.control.code) && s.merged >= HYBRID_THRESHOLD)
      .sort((a, b) => b.merged - a.merged || a.control.code.localeCompare(b.control.code));

    const picked = [...focusedItems, ...rest].slice(0, Math.max(limit, focusedItems.length));
    return picked.map((s) => ({
      ...s.control,
      score: focusSet.has(s.control.code) ? 9999 : Math.round(s.merged * 100),
      matchedTokens: s.matchedTokens,
    }));
  } catch (error) {
    console.warn('Hybrid retrieval degraded to keyword search:', error instanceof Error ? error.message : error);
    const ranked = keywordRanked.filter((c) => c.score >= minScore).slice(0, limit);
    if (focusSet.size === 0) return ranked;
    const rankedCodes = new Set(ranked.map((r) => r.code));
    const focused = controls
      .filter((c) => focusSet.has(c.code) && !rankedCodes.has(c.code))
      .map((c) => ({ ...c, score: 9999, matchedTokens: [] }));
    return [...focused, ...ranked].slice(0, Math.max(limit, focused.length));
  }
}

export { buildExcerpt };

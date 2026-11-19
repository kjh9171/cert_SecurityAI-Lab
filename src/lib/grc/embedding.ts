/**
 * 로컬(LM Studio) 임베딩 클라이언트 — Hybrid RAG
 * 외부 API 없이 OMODEPS_URL의 /v1/embeddings 를 사용한다.
 */

export interface EmbedOptions {
  model?: string;
  timeoutMs?: number;
}

export async function embedText(text: string, opts: EmbedOptions = {}): Promise<number[]> {
  const model = opts.model ?? process.env.OMODEPS_EMBED_MODEL ?? 'text-embedding-nomic-embed-text-v1.5';
  const rawBase = process.env.OMODEPS_URL?.replace(/\/+$/, '').replace(/\/v1$/i, '');
  if (!rawBase) throw new Error('OMODEPS_URL is not set');

  const res = await fetch(`${rawBase}/v1/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, input: text.slice(0, 8000) }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 120000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) {
    throw new Error(`Embedding error: ${res.status} ${data?.error ?? ''}`.trim());
  }
  const vector = data?.data?.[0]?.embedding;
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new Error('Embedding response missing vector');
  }
  return vector as number[];
}

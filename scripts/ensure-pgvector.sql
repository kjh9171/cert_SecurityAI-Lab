-- Phase 6 재현용 DDL — 새 배포/볼륨 재생성 시 실행
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS control_embeddings (
  control_code TEXT PRIMARY KEY REFERENCES "ISMSControl"(code) ON DELETE CASCADE,
  embedding VECTOR(1024) NOT NULL,
  model TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

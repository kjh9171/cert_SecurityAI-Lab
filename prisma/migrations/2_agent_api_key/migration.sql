-- 에이전트용 API 키 테이블 추가(기존 데이터 변경 없음)
CREATE TABLE "AgentApiKey" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '기본 키',
    "prefix" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lastUsedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgentApiKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AgentApiKey_hash_key" ON "AgentApiKey"("hash");
CREATE INDEX "AgentApiKey_userId_idx" ON "AgentApiKey"("userId");
CREATE INDEX "AgentApiKey_prefix_idx" ON "AgentApiKey"("prefix");

ALTER TABLE "AgentApiKey" ADD CONSTRAINT "AgentApiKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

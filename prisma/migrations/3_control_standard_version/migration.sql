-- ISMS-P 기준 버전 관리: 통제항목에 버전·시행일 부여(기존 행은 2026 버전으로 간주)
ALTER TABLE "ISMSControl"
  ADD COLUMN "standardVersion" TEXT NOT NULL DEFAULT '2026',
  ADD COLUMN "effectiveFrom" TIMESTAMP(3);

CREATE INDEX "ISMSControl_standardVersion_idx" ON "ISMSControl"("standardVersion");

-- 상시 점검(F-506): 통제항목별 상시 적용 여부 플래그(기존 행은 false)
ALTER TABLE "ISMSControl"
  ADD COLUMN "isAlwaysOn" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "ISMSControl_isAlwaysOn_idx" ON "ISMSControl"("isAlwaysOn");

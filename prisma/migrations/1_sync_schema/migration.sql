-- pgvector (control_embeddings.embedding)
CREATE EXTENSION IF NOT EXISTS vector;

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LogType" ADD VALUE 'SCAN_UPDATE';
ALTER TYPE "LogType" ADD VALUE 'SCAN_DELETE';
ALTER TYPE "LogType" ADD VALUE 'REPORT_CREATE';
ALTER TYPE "LogType" ADD VALUE 'REPORT_UPDATE';
ALTER TYPE "LogType" ADD VALUE 'REPORT_DELETE';
ALTER TYPE "LogType" ADD VALUE 'NETWORK_DIAGRAM_CREATE';
ALTER TYPE "LogType" ADD VALUE 'NETWORK_DIAGRAM_DELETE';

-- AlterTable
ALTER TABLE "FeatureFlag" ADD COLUMN     "value" TEXT;

-- AlterTable
ALTER TABLE "GapAnalysis" ADD COLUMN     "organizationId" TEXT;

-- AlterTable
ALTER TABLE "OperationManual" ADD COLUMN     "organizationId" TEXT;

-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "approvalComment" TEXT;

-- CreateTable
CREATE TABLE "control_embeddings" (
    "control_code" TEXT NOT NULL,
    "embedding" vector(1024) NOT NULL,
    "model" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "control_embeddings_pkey" PRIMARY KEY ("control_code")
);

-- CreateTable
CREATE TABLE "Evidence" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT,
    "title" TEXT NOT NULL,
    "docType" TEXT NOT NULL DEFAULT 'EVIDENCE',
    "filePath" TEXT,
    "extractedText" TEXT,
    "mappedControlCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "aiReviewComment" TEXT,
    "version" TEXT NOT NULL DEFAULT '1.0',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "risk_assessment_items" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT,
    "assetId" TEXT,
    "title" TEXT NOT NULL,
    "category" TEXT,
    "confidentiality" INTEGER NOT NULL DEFAULT 1,
    "integrity" INTEGER NOT NULL DEFAULT 1,
    "availability" INTEGER NOT NULL DEFAULT 1,
    "assetValue" INTEGER NOT NULL DEFAULT 3,
    "threatLikelihood" INTEGER NOT NULL DEFAULT 1,
    "vulnerabilitySeverity" INTEGER NOT NULL DEFAULT 1,
    "dor" INTEGER NOT NULL DEFAULT 3,
    "doa" INTEGER NOT NULL DEFAULT 36,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "treatment" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "risk_assessment_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Evidence_userId_idx" ON "Evidence"("userId");

-- CreateIndex
CREATE INDEX "Evidence_organizationId_idx" ON "Evidence"("organizationId");

-- CreateIndex
CREATE INDEX "Evidence_docType_idx" ON "Evidence"("docType");

-- CreateIndex
CREATE INDEX "risk_assessment_items_userId_idx" ON "risk_assessment_items"("userId");

-- CreateIndex
CREATE INDEX "risk_assessment_items_organizationId_idx" ON "risk_assessment_items"("organizationId");

-- CreateIndex
CREATE INDEX "risk_assessment_items_assetId_idx" ON "risk_assessment_items"("assetId");

-- CreateIndex
CREATE INDEX "risk_assessment_items_status_idx" ON "risk_assessment_items"("status");

-- CreateIndex
CREATE INDEX "GapAnalysis_organizationId_idx" ON "GapAnalysis"("organizationId");

-- CreateIndex
CREATE INDEX "OperationManual_organizationId_idx" ON "OperationManual"("organizationId");

-- AddForeignKey
ALTER TABLE "control_embeddings" ADD CONSTRAINT "control_embeddings_control_code_fkey" FOREIGN KEY ("control_code") REFERENCES "ISMSControl"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GapAnalysis" ADD CONSTRAINT "GapAnalysis_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationManual" ADD CONSTRAINT "OperationManual_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_assessment_items" ADD CONSTRAINT "risk_assessment_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_assessment_items" ADD CONSTRAINT "risk_assessment_items_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_assessment_items" ADD CONSTRAINT "risk_assessment_items_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE SET NULL ON UPDATE CASCADE;


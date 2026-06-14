-- CreateEnum
CREATE TYPE "IsmsDomain" AS ENUM ('MANAGEMENT', 'PROTECTION', 'PERSONAL_INFO');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'MANAGER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('FREE', 'PRO', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('PENDING', 'ANSWERED', 'CLOSED');

-- CreateEnum
CREATE TYPE "NoticeType" AS ENUM ('GENERAL', 'UPDATE', 'SECURITY', 'MAINTENANCE', 'VIDEO');

-- CreateEnum
CREATE TYPE "LogType" AS ENUM ('LOGIN', 'LOGOUT', 'ASSET_CREATE', 'ASSET_UPDATE', 'ASSET_DELETE', 'SCAN_UPLOAD', 'SCAN_ANALYZE', 'REPORT_VIEW', 'GAP_UPDATE', 'MANUAL_UPDATE', 'INQUIRY_CREATE', 'ADMIN_ACTION');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "OrganizationRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER', 'AUDITOR');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "KisaDomain" AS ENUM ('SERVER_LINUX', 'SERVER_WINDOWS', 'NETWORK', 'DATABASE', 'CLOUD', 'WEB', 'PC');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "password" TEXT,
    "image" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "plan" "Plan" NOT NULL DEFAULT 'FREE',
    "company" TEXT,
    "phone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "suspendedAt" TIMESTAMP(3),
    "suspendReason" TEXT,
    "can_initiate_isms_review" BOOLEAN NOT NULL DEFAULT false,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "isSecurityOfficer" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "os" TEXT,
    "managerName" TEXT,
    "responsiblePerson" TEXT,
    "serverAdmin" TEXT,
    "ipAddresses" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "networkZone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "tags" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Diagnostic" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assetId" TEXT,
    "ipAddress" TEXT NOT NULL,
    "hostname" TEXT,
    "osInfo" TEXT,
    "openPorts" TEXT,
    "services" TEXT,
    "vulnerabilities" TEXT,
    "status" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Diagnostic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evaluation" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "checkId" TEXT NOT NULL,
    "originalSeverity" TEXT NOT NULL,
    "adjustedSeverity" TEXT,
    "confidentiality" TEXT,
    "integrity" TEXT,
    "availability" TEXT,
    "situationDesc" TEXT,
    "complianceStatus" TEXT,
    "remediationPlan" TEXT,
    "ownerName" TEXT,
    "remediationMethod" TEXT,
    "dueDate" TIMESTAMP(3),
    "verificationMethod" TEXT,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completionDate" TIMESTAMP(3),
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "evidenceConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "ismsControls" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Evaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "InquiryStatus" NOT NULL DEFAULT 'PENDING',
    "answer" TEXT,
    "answeredBy" TEXT,
    "answeredAt" TIMESTAMP(3),
    "telegramSent" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
    "guestName" TEXT,
    "guestEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assetId" TEXT,
    "target" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "score" INTEGER,
    "critical" INTEGER NOT NULL DEFAULT 0,
    "high" INTEGER NOT NULL DEFAULT 0,
    "medium" INTEGER NOT NULL DEFAULT 0,
    "low" INTEGER NOT NULL DEFAULT 0,
    "rawResult" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScanHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistAnswer" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "category" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChecklistAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ISMSControl" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "requirement" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "keyChecks" TEXT,
    "objective" TEXT,
    "ismsDomain" "IsmsDomain" NOT NULL DEFAULT 'MANAGEMENT',

    CONSTRAINT "ISMSControl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ISMSSpec" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "controlId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "complianceStatus" TEXT NOT NULL,
    "situationDesc" TEXT,
    "evidenceDesc" TEXT,
    "ownerDept" TEXT,
    "ownerName" TEXT,
    "relatedDocs" TEXT,
    "reviewCycle" TEXT,
    "lastReviewDate" TIMESTAMP(3),
    "nextReviewDate" TIMESTAMP(3),
    "improvementPlan" TEXT,
    "improvementDueDate" TIMESTAMP(3),
    "evidenceFiles" TEXT,
    "gapStatus" TEXT,
    "gapScore" INTEGER,
    "relatedVulns" TEXT,
    "lastGapSync" TIMESTAMP(3),
    "adminComment" TEXT,
    "reviewerId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "isOperating" BOOLEAN NOT NULL DEFAULT false,
    "certificationType" TEXT,
    "operatingStatus" TEXT,
    "relatedDocuments" TEXT,
    "recordHistory" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ISMSSpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VulnISMSMapping" (
    "id" TEXT NOT NULL,
    "vulnType" TEXT NOT NULL,
    "checkId" TEXT NOT NULL,
    "controlId" TEXT NOT NULL,
    "impactLevel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VulnISMSMapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GapAnalysis" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "complianceItemId" TEXT NOT NULL,
    "year" INTEGER NOT NULL DEFAULT 2026,
    "status" TEXT NOT NULL,
    "operationStatus" TEXT,
    "certType" TEXT,
    "operationDetail" TEXT,
    "relatedDocs" TEXT,
    "evidenceRecords" TEXT,
    "evidence" TEXT,
    "assessment" TEXT,
    "remediation" TEXT,
    "relatedEvidence" TEXT,
    "interviewee" TEXT,
    "score" INTEGER NOT NULL DEFAULT 0,
    "managerName" TEXT,
    "reviewDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GapAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanScript" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assetId" TEXT,
    "assetType" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "description" TEXT,
    "downloaded" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScanScript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScriptCheckItem" (
    "id" TEXT NOT NULL,
    "scriptId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "checkName" TEXT NOT NULL,
    "description" TEXT,
    "command" TEXT,
    "expectedResult" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "remediation" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScriptCheckItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scan_uploads" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT,
    "assetId" TEXT,
    "vulnerabilityId" TEXT,
    "fileName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "critical" INTEGER NOT NULL,
    "high" INTEGER NOT NULL,
    "medium" INTEGER NOT NULL,
    "low" INTEGER NOT NULL,
    "rawResult" TEXT,
    "findings" TEXT,
    "fileHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scan_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklists" (
    "id" TEXT NOT NULL,
    "vulnerabilityId" TEXT NOT NULL,
    "stepIndex" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vulnerabilities" (
    "id" TEXT NOT NULL,
    "scanUploadId" TEXT NOT NULL,
    "cveId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "impact" TEXT,
    "recommendation" TEXT,
    "severity" TEXT NOT NULL,
    "effort" TEXT,
    "estimatedTime" TEXT,
    "assetName" TEXT,
    "remediationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "remediationNote" TEXT,
    "remediatedAt" TIMESTAMP(3),
    "remediatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vulnerabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cve_cache" (
    "id" TEXT NOT NULL,
    "cveId" TEXT NOT NULL,
    "cweId" TEXT,
    "severity" TEXT NOT NULL,
    "cvssScore" DOUBLE PRECISION,
    "description" TEXT,
    "publishedAt" TIMESTAMP(3),
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "osType" TEXT,
    "keywords" TEXT,

    CONSTRAINT "cve_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "server_cve_findings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scanUploadId" TEXT NOT NULL,
    "cveId" TEXT NOT NULL,
    "cweId" TEXT,
    "severity" TEXT NOT NULL,
    "cvssScore" DOUBLE PRECISION,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "affectedOS" TEXT,
    "affectedSvc" TEXT,
    "recommendation" TEXT,
    "isConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "server_cve_findings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assetId" TEXT,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "version" TEXT NOT NULL DEFAULT '1.0',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "lastModifiedById" TEXT,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnifiedReportEditorState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "editorState" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnifiedReportEditorState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationManual" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "domain" TEXT,
    "area" TEXT,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "version" TEXT NOT NULL DEFAULT '1.0',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "rejectReason" TEXT,
    "submittedAt" TIMESTAMP(3),
    "signature" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperationManual_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualVersion" (
    "id" TEXT NOT NULL,
    "manualId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "domain" TEXT,
    "area" TEXT,
    "changeLog" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManualVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notice" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" "NoticeType" NOT NULL DEFAULT 'GENERAL',
    "videoUrl" TEXT,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "startDate" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Notice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoticeAttachment" (
    "id" TEXT NOT NULL,
    "noticeId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoticeAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "link" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "plan" "Plan",
    "role" "Role",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "paymentId" TEXT,
    "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
    "amount" DOUBLE PRECISION,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "exchangeRate" DOUBLE PRECISION,
    "exchangeRateDate" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "refundedAt" TIMESTAMP(3),
    "refundReason" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YearAssessmentFinalization" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approverComment" TEXT,
    "revertedBy" TEXT,
    "revertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YearAssessmentFinalization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinalizationApproval" (
    "id" TEXT NOT NULL,
    "finalizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "approverName" TEXT NOT NULL,
    "approverComment" TEXT,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinalizationApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GapAnalysisResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "diagnosticId" TEXT,
    "totalControls" INTEGER NOT NULL DEFAULT 80,
    "compliantCount" INTEGER NOT NULL DEFAULT 0,
    "partialCount" INTEGER NOT NULL DEFAULT 0,
    "gapCount" INTEGER NOT NULL DEFAULT 0,
    "overallScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "categoryScores" TEXT,
    "controlResults" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GapAnalysisResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "network_topologies" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "prompt" TEXT,
    "diagramData" JSONB NOT NULL,
    "assetIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "generatedByAI" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "network_topologies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gapAnalysisId" TEXT,
    "scanUploadId" TEXT NOT NULL,
    "vulnerabilityId" TEXT,
    "complianceItemId" TEXT NOT NULL,
    "linkageType" TEXT NOT NULL DEFAULT 'direct',
    "relevanceScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "impactAnalysis" TEXT,
    "recommendation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScanResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnifiedReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "reportType" TEXT NOT NULL DEFAULT 'comprehensive',
    "year" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "summary" TEXT,
    "scanResults" TEXT,
    "gapAnalysis" TEXT,
    "manualContent" TEXT,
    "complianceScore" DOUBLE PRECISION,
    "recommendations" TEXT,
    "finalizedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnifiedReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "page_access_overrides" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pagePath" TEXT NOT NULL,
    "access" TEXT NOT NULL,
    "reason" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_access_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "LogType" NOT NULL,
    "action" TEXT NOT NULL,
    "target" TEXT,
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnostic_runs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "scanData" JSONB,
    "aiReport" JSONB,
    "errorMsg" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnostic_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeatureFlag" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "plans" "Plan"[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIUsageLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "model" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL,
    "outputTokens" INTEGER NOT NULL,
    "estimatedCostUsd" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL,
    "latencyMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIUsageLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "ownerId" TEXT NOT NULL,
    "plan" "Plan" NOT NULL DEFAULT 'FREE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "OrganizationRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationInvitation" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "OrganizationRole" NOT NULL DEFAULT 'MEMBER',
    "token" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "invitedById" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kisa_controls" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "kisaItemId" TEXT NOT NULL,
    "domain" "KisaDomain" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "threat" TEXT,
    "criteriaGood" TEXT,
    "criteriaBad" TEXT,
    "remediation" TEXT,
    "defaultSeverity" TEXT NOT NULL DEFAULT 'medium',
    "category" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kisa_controls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kisa_isms_mappings" (
    "id" TEXT NOT NULL,
    "kisaControlId" TEXT NOT NULL,
    "ismsControlId" TEXT NOT NULL,
    "relevance" TEXT NOT NULL DEFAULT 'direct',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kisa_isms_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "findings" (
    "id" TEXT NOT NULL,
    "scanUploadId" TEXT NOT NULL,
    "controlCode" TEXT NOT NULL,
    "controlName" TEXT NOT NULL,
    "category" TEXT,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "recommendation" TEXT,
    "evidence" TEXT,
    "status" TEXT NOT NULL,
    "scriptName" TEXT,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kisaControlId" TEXT,

    CONSTRAINT "findings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_reviews" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "authorName" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_videos" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "youtubeUrl" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_training_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "watchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_training_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_GapUnifiedReports" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_plan_idx" ON "User"("plan");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE INDEX "Asset_userId_idx" ON "Asset"("userId");

-- CreateIndex
CREATE INDEX "Asset_organizationId_idx" ON "Asset"("organizationId");

-- CreateIndex
CREATE INDEX "Diagnostic_userId_idx" ON "Diagnostic"("userId");

-- CreateIndex
CREATE INDEX "Diagnostic_status_idx" ON "Diagnostic"("status");

-- CreateIndex
CREATE INDEX "Diagnostic_ipAddress_idx" ON "Diagnostic"("ipAddress");

-- CreateIndex
CREATE INDEX "Evaluation_checkId_idx" ON "Evaluation"("checkId");

-- CreateIndex
CREATE INDEX "Evaluation_complianceStatus_idx" ON "Evaluation"("complianceStatus");

-- CreateIndex
CREATE INDEX "Evaluation_userId_idx" ON "Evaluation"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Evaluation_diagnosticId_checkId_key" ON "Evaluation"("diagnosticId", "checkId");

-- CreateIndex
CREATE INDEX "Inquiry_status_idx" ON "Inquiry"("status");

-- CreateIndex
CREATE INDEX "Inquiry_userId_idx" ON "Inquiry"("userId");

-- CreateIndex
CREATE INDEX "ScanHistory_userId_target_status_idx" ON "ScanHistory"("userId", "target", "status");

-- CreateIndex
CREATE INDEX "ScanHistory_target_idx" ON "ScanHistory"("target");

-- CreateIndex
CREATE INDEX "ScanHistory_status_idx" ON "ScanHistory"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ChecklistAnswer_userId_question_key" ON "ChecklistAnswer"("userId", "question");

-- CreateIndex
CREATE UNIQUE INDEX "ISMSControl_code_key" ON "ISMSControl"("code");

-- CreateIndex
CREATE INDEX "ISMSControl_domain_idx" ON "ISMSControl"("domain");

-- CreateIndex
CREATE INDEX "ISMSControl_area_idx" ON "ISMSControl"("area");

-- CreateIndex
CREATE INDEX "ISMSControl_ismsDomain_idx" ON "ISMSControl"("ismsDomain");

-- CreateIndex
CREATE INDEX "ISMSSpec_userId_idx" ON "ISMSSpec"("userId");

-- CreateIndex
CREATE INDEX "ISMSSpec_status_idx" ON "ISMSSpec"("status");

-- CreateIndex
CREATE INDEX "ISMSSpec_complianceStatus_idx" ON "ISMSSpec"("complianceStatus");

-- CreateIndex
CREATE INDEX "ISMSSpec_userId_status_complianceStatus_idx" ON "ISMSSpec"("userId", "status", "complianceStatus");

-- CreateIndex
CREATE UNIQUE INDEX "ISMSSpec_userId_controlId_version_key" ON "ISMSSpec"("userId", "controlId", "version");

-- CreateIndex
CREATE INDEX "VulnISMSMapping_vulnType_idx" ON "VulnISMSMapping"("vulnType");

-- CreateIndex
CREATE INDEX "VulnISMSMapping_checkId_idx" ON "VulnISMSMapping"("checkId");

-- CreateIndex
CREATE INDEX "VulnISMSMapping_controlId_idx" ON "VulnISMSMapping"("controlId");

-- CreateIndex
CREATE UNIQUE INDEX "VulnISMSMapping_vulnType_checkId_controlId_key" ON "VulnISMSMapping"("vulnType", "checkId", "controlId");

-- CreateIndex
CREATE INDEX "GapAnalysis_userId_idx" ON "GapAnalysis"("userId");

-- CreateIndex
CREATE INDEX "GapAnalysis_year_idx" ON "GapAnalysis"("year");

-- CreateIndex
CREATE UNIQUE INDEX "GapAnalysis_userId_complianceItemId_year_key" ON "GapAnalysis"("userId", "complianceItemId", "year");

-- CreateIndex
CREATE INDEX "ScanScript_assetType_idx" ON "ScanScript"("assetType");

-- CreateIndex
CREATE INDEX "ScanScript_isActive_idx" ON "ScanScript"("isActive");

-- CreateIndex
CREATE INDEX "ScriptCheckItem_scriptId_idx" ON "ScriptCheckItem"("scriptId");

-- CreateIndex
CREATE INDEX "ScriptCheckItem_category_idx" ON "ScriptCheckItem"("category");

-- CreateIndex
CREATE INDEX "ScriptCheckItem_severity_idx" ON "ScriptCheckItem"("severity");

-- CreateIndex
CREATE UNIQUE INDEX "scan_uploads_fileHash_key" ON "scan_uploads"("fileHash");

-- CreateIndex
CREATE INDEX "scan_uploads_userId_idx" ON "scan_uploads"("userId");

-- CreateIndex
CREATE INDEX "scan_uploads_organizationId_idx" ON "scan_uploads"("organizationId");

-- CreateIndex
CREATE INDEX "vulnerabilities_scanUploadId_idx" ON "vulnerabilities"("scanUploadId");

-- CreateIndex
CREATE INDEX "vulnerabilities_severity_idx" ON "vulnerabilities"("severity");

-- CreateIndex
CREATE INDEX "vulnerabilities_remediationStatus_idx" ON "vulnerabilities"("remediationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "cve_cache_cveId_key" ON "cve_cache"("cveId");

-- CreateIndex
CREATE INDEX "cve_cache_severity_idx" ON "cve_cache"("severity");

-- CreateIndex
CREATE INDEX "cve_cache_osType_idx" ON "cve_cache"("osType");

-- CreateIndex
CREATE INDEX "cve_cache_fetchedAt_idx" ON "cve_cache"("fetchedAt");

-- CreateIndex
CREATE INDEX "server_cve_findings_userId_idx" ON "server_cve_findings"("userId");

-- CreateIndex
CREATE INDEX "server_cve_findings_scanUploadId_idx" ON "server_cve_findings"("scanUploadId");

-- CreateIndex
CREATE INDEX "server_cve_findings_cveId_idx" ON "server_cve_findings"("cveId");

-- CreateIndex
CREATE INDEX "server_cve_findings_severity_idx" ON "server_cve_findings"("severity");

-- CreateIndex
CREATE UNIQUE INDEX "server_cve_findings_scanUploadId_cveId_key" ON "server_cve_findings"("scanUploadId", "cveId");

-- CreateIndex
CREATE INDEX "Report_userId_idx" ON "Report"("userId");

-- CreateIndex
CREATE INDEX "Report_assetId_idx" ON "Report"("assetId");

-- CreateIndex
CREATE INDEX "Report_approvedById_idx" ON "Report"("approvedById");

-- CreateIndex
CREATE INDEX "Report_lastModifiedById_idx" ON "Report"("lastModifiedById");

-- CreateIndex
CREATE INDEX "UnifiedReportEditorState_userId_idx" ON "UnifiedReportEditorState"("userId");

-- CreateIndex
CREATE INDEX "UnifiedReportEditorState_scanId_idx" ON "UnifiedReportEditorState"("scanId");

-- CreateIndex
CREATE UNIQUE INDEX "UnifiedReportEditorState_userId_scanId_key" ON "UnifiedReportEditorState"("userId", "scanId");

-- CreateIndex
CREATE INDEX "OperationManual_userId_idx" ON "OperationManual"("userId");

-- CreateIndex
CREATE INDEX "OperationManual_status_idx" ON "OperationManual"("status");

-- CreateIndex
CREATE INDEX "ManualVersion_manualId_idx" ON "ManualVersion"("manualId");

-- CreateIndex
CREATE INDEX "ManualVersion_userId_idx" ON "ManualVersion"("userId");

-- CreateIndex
CREATE INDEX "ManualVersion_createdAt_idx" ON "ManualVersion"("createdAt");

-- CreateIndex
CREATE INDEX "Notice_type_idx" ON "Notice"("type");

-- CreateIndex
CREATE INDEX "Notice_isPublished_idx" ON "Notice"("isPublished");

-- CreateIndex
CREATE INDEX "Notice_createdAt_idx" ON "Notice"("createdAt");

-- CreateIndex
CREATE INDEX "NoticeAttachment_noticeId_idx" ON "NoticeAttachment"("noticeId");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_createdAt_idx" ON "notifications"("createdAt");

-- CreateIndex
CREATE INDEX "notifications_plan_idx" ON "notifications"("plan");

-- CreateIndex
CREATE INDEX "notifications_role_idx" ON "notifications"("role");

-- CreateIndex
CREATE INDEX "subscriptions_userId_paymentStatus_idx" ON "subscriptions"("userId", "paymentStatus");

-- CreateIndex
CREATE INDEX "subscriptions_paymentStatus_idx" ON "subscriptions"("paymentStatus");

-- CreateIndex
CREATE INDEX "YearAssessmentFinalization_userId_idx" ON "YearAssessmentFinalization"("userId");

-- CreateIndex
CREATE INDEX "YearAssessmentFinalization_year_idx" ON "YearAssessmentFinalization"("year");

-- CreateIndex
CREATE UNIQUE INDEX "YearAssessmentFinalization_userId_year_key" ON "YearAssessmentFinalization"("userId", "year");

-- CreateIndex
CREATE INDEX "FinalizationApproval_finalizationId_idx" ON "FinalizationApproval"("finalizationId");

-- CreateIndex
CREATE INDEX "FinalizationApproval_userId_idx" ON "FinalizationApproval"("userId");

-- CreateIndex
CREATE INDEX "GapAnalysisResult_userId_idx" ON "GapAnalysisResult"("userId");

-- CreateIndex
CREATE INDEX "GapAnalysisResult_createdAt_idx" ON "GapAnalysisResult"("createdAt");

-- CreateIndex
CREATE INDEX "network_topologies_userId_idx" ON "network_topologies"("userId");

-- CreateIndex
CREATE INDEX "network_topologies_createdAt_idx" ON "network_topologies"("createdAt");

-- CreateIndex
CREATE INDEX "ScanResult_userId_idx" ON "ScanResult"("userId");

-- CreateIndex
CREATE INDEX "ScanResult_gapAnalysisId_idx" ON "ScanResult"("gapAnalysisId");

-- CreateIndex
CREATE INDEX "ScanResult_scanUploadId_idx" ON "ScanResult"("scanUploadId");

-- CreateIndex
CREATE INDEX "ScanResult_complianceItemId_idx" ON "ScanResult"("complianceItemId");

-- CreateIndex
CREATE INDEX "ScanResult_linkageType_idx" ON "ScanResult"("linkageType");

-- CreateIndex
CREATE INDEX "UnifiedReport_userId_year_idx" ON "UnifiedReport"("userId", "year");

-- CreateIndex
CREATE INDEX "UnifiedReport_year_idx" ON "UnifiedReport"("year");

-- CreateIndex
CREATE INDEX "UnifiedReport_reportType_idx" ON "UnifiedReport"("reportType");

-- CreateIndex
CREATE INDEX "UnifiedReport_status_idx" ON "UnifiedReport"("status");

-- CreateIndex
CREATE UNIQUE INDEX "UnifiedReport_userId_year_reportType_key" ON "UnifiedReport"("userId", "year", "reportType");

-- CreateIndex
CREATE INDEX "page_access_overrides_userId_idx" ON "page_access_overrides"("userId");

-- CreateIndex
CREATE INDEX "page_access_overrides_pagePath_idx" ON "page_access_overrides"("pagePath");

-- CreateIndex
CREATE UNIQUE INDEX "page_access_overrides_userId_pagePath_key" ON "page_access_overrides"("userId", "pagePath");

-- CreateIndex
CREATE INDEX "ActivityLog_userId_idx" ON "ActivityLog"("userId");

-- CreateIndex
CREATE INDEX "ActivityLog_type_idx" ON "ActivityLog"("type");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "diagnostic_runs_userId_idx" ON "diagnostic_runs"("userId");

-- CreateIndex
CREATE INDEX "diagnostic_runs_status_idx" ON "diagnostic_runs"("status");

-- CreateIndex
CREATE UNIQUE INDEX "FeatureFlag_key_key" ON "FeatureFlag"("key");

-- CreateIndex
CREATE INDEX "FeatureFlag_key_idx" ON "FeatureFlag"("key");

-- CreateIndex
CREATE INDEX "AIUsageLog_userId_idx" ON "AIUsageLog"("userId");

-- CreateIndex
CREATE INDEX "AIUsageLog_createdAt_idx" ON "AIUsageLog"("createdAt");

-- CreateIndex
CREATE INDEX "AIUsageLog_model_idx" ON "AIUsageLog"("model");

-- CreateIndex
CREATE INDEX "AIUsageLog_operation_idx" ON "AIUsageLog"("operation");

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "Organization_ownerId_idx" ON "Organization"("ownerId");

-- CreateIndex
CREATE INDEX "Organization_slug_idx" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "OrganizationMember_organizationId_idx" ON "OrganizationMember"("organizationId");

-- CreateIndex
CREATE INDEX "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationMember_organizationId_userId_key" ON "OrganizationMember"("organizationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationInvitation_token_key" ON "OrganizationInvitation"("token");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_organizationId_idx" ON "OrganizationInvitation"("organizationId");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_email_idx" ON "OrganizationInvitation"("email");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_token_idx" ON "OrganizationInvitation"("token");

-- CreateIndex
CREATE UNIQUE INDEX "kisa_controls_code_key" ON "kisa_controls"("code");

-- CreateIndex
CREATE INDEX "kisa_controls_domain_idx" ON "kisa_controls"("domain");

-- CreateIndex
CREATE INDEX "kisa_controls_kisaItemId_idx" ON "kisa_controls"("kisaItemId");

-- CreateIndex
CREATE INDEX "kisa_controls_category_idx" ON "kisa_controls"("category");

-- CreateIndex
CREATE INDEX "kisa_isms_mappings_kisaControlId_idx" ON "kisa_isms_mappings"("kisaControlId");

-- CreateIndex
CREATE INDEX "kisa_isms_mappings_ismsControlId_idx" ON "kisa_isms_mappings"("ismsControlId");

-- CreateIndex
CREATE UNIQUE INDEX "kisa_isms_mappings_kisaControlId_ismsControlId_key" ON "kisa_isms_mappings"("kisaControlId", "ismsControlId");

-- CreateIndex
CREATE INDEX "findings_scanUploadId_idx" ON "findings"("scanUploadId");

-- CreateIndex
CREATE INDEX "findings_controlCode_idx" ON "findings"("controlCode");

-- CreateIndex
CREATE INDEX "findings_severity_idx" ON "findings"("severity");

-- CreateIndex
CREATE INDEX "findings_status_idx" ON "findings"("status");

-- CreateIndex
CREATE INDEX "findings_kisaControlId_idx" ON "findings"("kisaControlId");

-- CreateIndex
CREATE INDEX "training_reviews_createdAt_idx" ON "training_reviews"("createdAt");

-- CreateIndex
CREATE INDEX "training_videos_isPublished_isFeatured_order_idx" ON "training_videos"("isPublished", "isFeatured", "order");

-- CreateIndex
CREATE INDEX "training_videos_order_idx" ON "training_videos"("order");

-- CreateIndex
CREATE INDEX "training_videos_category_idx" ON "training_videos"("category");

-- CreateIndex
CREATE INDEX "user_training_progress_userId_idx" ON "user_training_progress"("userId");

-- CreateIndex
CREATE INDEX "user_training_progress_videoId_idx" ON "user_training_progress"("videoId");

-- CreateIndex
CREATE UNIQUE INDEX "user_training_progress_userId_videoId_key" ON "user_training_progress"("userId", "videoId");

-- CreateIndex
CREATE UNIQUE INDEX "_GapUnifiedReports_AB_unique" ON "_GapUnifiedReports"("A", "B");

-- CreateIndex
CREATE INDEX "_GapUnifiedReports_B_index" ON "_GapUnifiedReports"("B");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Diagnostic" ADD CONSTRAINT "Diagnostic_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Diagnostic" ADD CONSTRAINT "Diagnostic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_checkId_fkey" FOREIGN KEY ("checkId") REFERENCES "ISMSControl"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanHistory" ADD CONSTRAINT "ScanHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistAnswer" ADD CONSTRAINT "ChecklistAnswer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ISMSSpec" ADD CONSTRAINT "ISMSSpec_controlId_fkey" FOREIGN KEY ("controlId") REFERENCES "ISMSControl"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ISMSSpec" ADD CONSTRAINT "ISMSSpec_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VulnISMSMapping" ADD CONSTRAINT "VulnISMSMapping_controlId_fkey" FOREIGN KEY ("controlId") REFERENCES "ISMSControl"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GapAnalysis" ADD CONSTRAINT "GapAnalysis_complianceItemId_fkey" FOREIGN KEY ("complianceItemId") REFERENCES "ISMSControl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GapAnalysis" ADD CONSTRAINT "GapAnalysis_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanScript" ADD CONSTRAINT "ScanScript_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanScript" ADD CONSTRAINT "ScanScript_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScriptCheckItem" ADD CONSTRAINT "ScriptCheckItem_scriptId_fkey" FOREIGN KEY ("scriptId") REFERENCES "ScanScript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scan_uploads" ADD CONSTRAINT "scan_uploads_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scan_uploads" ADD CONSTRAINT "scan_uploads_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_lastModifiedById_fkey" FOREIGN KEY ("lastModifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnifiedReportEditorState" ADD CONSTRAINT "UnifiedReportEditorState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnifiedReportEditorState" ADD CONSTRAINT "UnifiedReportEditorState_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "scan_uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationManual" ADD CONSTRAINT "OperationManual_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationManual" ADD CONSTRAINT "OperationManual_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualVersion" ADD CONSTRAINT "ManualVersion_manualId_fkey" FOREIGN KEY ("manualId") REFERENCES "OperationManual"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualVersion" ADD CONSTRAINT "ManualVersion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoticeAttachment" ADD CONSTRAINT "NoticeAttachment_noticeId_fkey" FOREIGN KEY ("noticeId") REFERENCES "Notice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YearAssessmentFinalization" ADD CONSTRAINT "YearAssessmentFinalization_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalizationApproval" ADD CONSTRAINT "FinalizationApproval_finalizationId_fkey" FOREIGN KEY ("finalizationId") REFERENCES "YearAssessmentFinalization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "network_topologies" ADD CONSTRAINT "network_topologies_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanResult" ADD CONSTRAINT "ScanResult_gapAnalysisId_fkey" FOREIGN KEY ("gapAnalysisId") REFERENCES "GapAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanResult" ADD CONSTRAINT "ScanResult_scanUploadId_fkey" FOREIGN KEY ("scanUploadId") REFERENCES "scan_uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanResult" ADD CONSTRAINT "ScanResult_vulnerabilityId_fkey" FOREIGN KEY ("vulnerabilityId") REFERENCES "vulnerabilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanResult" ADD CONSTRAINT "ScanResult_complianceItemId_fkey" FOREIGN KEY ("complianceItemId") REFERENCES "ISMSControl"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnifiedReport" ADD CONSTRAINT "UnifiedReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "page_access_overrides" ADD CONSTRAINT "page_access_overrides_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnostic_runs" ADD CONSTRAINT "diagnostic_runs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIUsageLog" ADD CONSTRAINT "AIUsageLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kisa_isms_mappings" ADD CONSTRAINT "kisa_isms_mappings_kisaControlId_fkey" FOREIGN KEY ("kisaControlId") REFERENCES "kisa_controls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kisa_isms_mappings" ADD CONSTRAINT "kisa_isms_mappings_ismsControlId_fkey" FOREIGN KEY ("ismsControlId") REFERENCES "ISMSControl"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_kisaControlId_fkey" FOREIGN KEY ("kisaControlId") REFERENCES "kisa_controls"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_scanUploadId_fkey" FOREIGN KEY ("scanUploadId") REFERENCES "scan_uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_reviews" ADD CONSTRAINT "training_reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_training_progress" ADD CONSTRAINT "user_training_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_training_progress" ADD CONSTRAINT "user_training_progress_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "training_videos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GapUnifiedReports" ADD CONSTRAINT "_GapUnifiedReports_A_fkey" FOREIGN KEY ("A") REFERENCES "GapAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GapUnifiedReports" ADD CONSTRAINT "_GapUnifiedReports_B_fkey" FOREIGN KEY ("B") REFERENCES "UnifiedReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;


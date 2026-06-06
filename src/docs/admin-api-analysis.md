# Admin API 분석 보고서

CERT SecurityAI Lab - 관리자 API 엔드포인트 분석

**작성일**: 2026-06-03  
**분석 대상**: `/api/admin/*` 모든 라우트  
**버전**: Next.js 14 App Router

---

## 📋 Executive Summary

현재 `/api/admin/*` 경로는 **단일 파일 기반 (monolithic)** 구조로 구현되어 있으며, 비즈니스 로직이 API route handler 내부에 집중되어 있습니다. 서비스 레이어 추출 필요성이 높습니다.

### 주요 발견사항

| 항목 | 상태 | 비고 |
|------|------|------|
| 인증/인가 | ✅ 완료 | NextAuth JWT + `role === 'ADMIN'` 체크 |
| 비즈니스 로직 위치 | ⚠️ route 내부 | 서비스 레이어로 분리 권장 |
| Prisma 모델 매핑 | ✅ 명확 | 스키마 기반 정확한 매핑 가능 |
| API Response 구조 | ✅ 일관성 있음 | `{ stats }`, `{ logs }` 등 패턴화됨 |

---

## 🗺️ 1. API 엔드포인트 목록

### GET Endpoints

| Endpoint | HTTP 메서드 | Description | Prisma Models | Response Structure |
|----------|-------------|-------------|---------------|-------------------|
| `/api/admin/*` | GET | 관리자 대시보드 오버라이드 (tab 기반) | `User`, `ScanUpload`, `Inquiry`, `Notice`, `Asset`, `Report`, `OperationManual`, `ScanScript`, `Subscription` | `{ users: [], stats: {...} }` or `{ overview: {...} }` or `{ scans: [...] }` etc. |
| `/api/admin/stats` | GET | 통계 데이터 | `User`, `Asset`, `Inquiry`, `Notice`, `ScanUpload`, `Vulnerability` (aggregate) | `{ stats: { totalUsers, planDistribution, ... } }` |
| `/api/admin/overview` | ❌ 존재하지 않음 | - | - | 404 |
| `/api/admin/logs` | GET | 활동 로그 조회 | `ActivityLog`, `User` | `{ logs: [...], pagination: {...}, filters: {...} }` |
| `/api/admin/anomalies` | GET | 이상행위 탐지 | `ActivityLog`, `User`, `ScanUpload` (aggregate) | `{ anomalies: [...], summary: {...} }` |
| `/api/admin/health` | GET | 시스템 상태 | `User`, `ScanUpload`, `Asset`, `Report`, `Diagnostic`, `GapAnalysis`, `Inquiry`, `Notification`, `ActivityLog` | `{ status, uptime, database: {...}, users: {...}, activity: {...} }` |
| `/api/admin/scans` | GET (tab=scans) | 스캔 목록 조회 | `ScanUpload`, `User`, `Asset` | `{ scans: [...], stats: {...} }` |
| `/api/admin/inquiries` | GET (tab=inquiries) | 문의사항 목록 | `Inquiry`, `User` | `{ inquiries: [...], stats: {...} }` |
| `/api/admin/notices` | GET (tab=notices) | 공지사항 목록 | `Notice` | `{ notices: [...], stats: {...} }` |
| `/api/admin/scripts` | GET | 스크립트 목록 | `ScanScript`, `User`, `Asset`, `ScriptCheckItem` | `{ scripts: [...], total, stats: {...}, filters: {...} }` |
| `/api/admin/isms-manuals` | GET | ISMS 매뉴얼 조회 | `GapAnalysis`, `ISMSSpec`, `ISMSControl`, `User` | `{ records: [...], total, stats: {...} }` |
| `/api/admin/finalize` | GET | 연도별 평가 최종결제 | `YearAssessmentFinalization`, `User` | `{ finalizations: [...] }` |

### POST Endpoints

| Endpoint | HTTP 메서드 | Description | Prisma Models | Response Structure |
|----------|-------------|-------------|---------------|-------------------|
| `/api/admin/*` (POST) | POST | 다양한 액션 수행 (action 기반) | `User`, `Inquiry`, `Notice`, `Asset`, `Report`, `ScanScript`, `Subscription`, `PageAccessOverride` | `{ user }` or `{ inquiry }` or `{ notice }` etc. |
| `/api/admin/scripts` | POST | 스크립트 생성 | `ScanScript` | `{ script, message: '스크립트가 생성되었습니다.' }` |
| `/api/admin/page-access` | POST | 페이지 접근 오버라이드 | `PageAccessOverride` | `{ override, message: '저장되었습니다.' }` |
| `/api/admin/bulk-delete-scans` | POST | 대량 스캔 삭제 | `ScanUpload`, `Vulnerability`, `ServerCVEFinding`, `Diagnostic`, `Evaluation`, `Report` | `{ message, deletedCount }` |

### PATCH Endpoints

| Endpoint | HTTP 메서드 | Description | Prisma Models | Response Structure |
|----------|-------------|-------------|---------------|-------------------|
| `/api/admin/*` (PATCH) | PATCH | 사용자/엔티티 수정 | `User`, `Inquiry`, `Notice`, `Asset`, `Report`, `ScanUpload`, `Subscription`, `OperationManual`, `YearAssessmentFinalization` | `{ user }` or `{ inquiry }` etc. |
| `/api/admin/scripts` | PATCH | 스크립트 수정 | `ScanScript` | `{ script, message: '스크립트가 수정되었습니다.' }` |
| `/api/admin/finalize` | PATCH | 최종결제 상태 수정 | `YearAssessmentFinalization` | `{ finalization }` |

### DELETE Endpoints

| Endpoint | HTTP 메서드 | Description | Prisma Models | Response Structure |
|----------|-------------|-------------|---------------|-------------------|
| `/api/admin/*` (DELETE) | DELETE | 엔티티 삭제 | `User`, `Notice`, `Inquiry`, `ScanUpload`, `ScanScript`, `Report`, `OperationManual`, `Asset`, `YearAssessmentFinalization`, `PageAccessOverride` | `{ success: true }` or cascade delete |
| `/api/admin/scripts` | DELETE | 스크립트 삭제 | `ScanScript`, `ScriptCheckItem` (cascade) | `{ message: '스크립트가 삭제되었습니다.' }` |
| `/api/admin/logs` | ❌ 없음 | - | - | 404 |
| `/api/admin/anomalies` | ❌ 없음 | - | - | 404 |
| `/api/admin/health` | ❌ 없음 | - | - | 404 |
| `/api/admin/stats` | ❌ 없음 | - | - | 404 |

---

## 🗄️ 2. Prisma 모델 매핑도 (텍스트 기반)

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN API - Prisma Model Mapping                  │
└─────────────────────────────────────────────────────────────────────┘

User Model ───────────────────────────────────────────────────────────
  ├── stats (plan distribution)
  ├── logs (activityLogs)
  ├── anomalies (brute force, dormant users)
  ├── overview (user list + stats)
  └── finalize (yearAssessments)

ScanUpload Model ──────────────────────────────────────────────────────
  ├── stats (critical/high/medium/low counts, avg score)
  ├── scans (scan list with user/asset info)
  ├── anomalies (bulk uploads detection)
  ├── health (24h activity count)
  ├── bulk-delete-scans (cascade delete vulnerabilities)
  └── finalize (not directly related)

ActivityLog Model ─────────────────────────────────────────────────────
  ├── logs (filter by type, user, date range)
  ├── anomalies (brute force, admin overactive, bulk upload)
  └── health (recent errors)

Asset Model ──────────────────────────────────────────────────────────
  ├── overview (count)
  ├── scripts (assetType filter)
  └── DELETE cascade (reports → scanUploads → vulnerabilities → CVE findings)

Inquiry Model ────────────────────────────────────────────────────────
  ├── stats (total, pending count)
  ├── overview (recent inquiries)
  ├── PATCH (update answer, status)
  └── DELETE (soft/hard delete)

Notice Model ─────────────────────────────────────────────────────────
  ├── stats (count)
  ├── overview (pinned notices)
  ├── PATCH (update title/content/type/pinned/etc.)
  └── DELETE (by noticeId query param)

Subscription Model ──────────────────────────────────────────────────
  ├── stats (status distribution, MRR calculation)
  ├── overview (subscription analytics, churn rate)
  ├── PATCH (update paymentStatus, plan, amount, expiresAt)
  ├── POST (approvePayment, rejectPayment, refundPayment, updatePayment)
  └── DELETE (deletePayment)

ScanScript Model ─────────────────────────────────────────────────────
  ├── scripts (list with stats)
  ├── POST (create script)
  ├── PATCH (update script)
  └── DELETE (script + checkItems cascade)

OperationManual Model ───────────────────────────────────────────────
  ├── overview (manuals list)
  └── PATCH (updateManualStatus)

Report Model ─────────────────────────────────────────────────────────
  ├── overview (reports list)
  └── DELETE cascade (from assetId or content contains scanId)

PageAccessOverride Model ─────────────────────────────────────────────
  ├── page-access GET (list overrides)
  ├── POST (upsert override)
  └── DELETE (by id query param)

ISMSSpec Model ───────────────────────────────────────────────────────
  ├── isms-manuals (gapAnalysis with ISMSControl join)

YearAssessmentFinalization Model ─────────────────────────────────────
  ├── finalize GET (list finalizations)
  ├── PATCH (update status, approvedBy, approverComment)
  └── DELETE (delete finalization)

Vulnerability Model ──────────────────────────────────────────────────
  ├── bulk-delete-scans (cascade delete by scanUploadId in)
  └── DELETE cascade (from scanUploadId)

ServerCVEFinding Model ───────────────────────────────────────────────
  ├── bulk-delete-scans (cascade delete by scanUploadId in)
  └── DELETE cascade (from scanUploadId)

Diagnostic Model ─────────────────────────────────────────────────────
  ├── DELETE cascade (from assetId → evaluations → diagnostics)

Evaluation Model ─────────────────────────────────────────────────────
  ├── DELETE cascade (from diagnosticId)

GapAnalysis Model ────────────────────────────────────────────────────
  ├── isms-manuals (gapAnalysis list with filters)

FinalizationApproval Model ──────────────────────────────────────────
  └── finalize (approvals relation)

Notification Model ──────────────────────────────────────────────────
  └── health (unread notifications count)

Report Model ─────────────────────────────────────────────────────────
  ├── DELETE cascade (from assetId or content contains scanId)
```

---

## 🔐 3. 인증/인가 요구사항 매핑

### 인증 패턴

모든 `/api/admin/*` 엔드포인트는 다음 인증 흐름을 따릅니다:

```typescript
// Pattern 1: GET 요청 - 인증 체크
const session = await getServerSession(authOptions);
if (!session?.user?.id || session.user.role !== 'ADMIN') {
  return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
}

// Pattern 2: POST/PATCH 요청 - 인증 체크 + 액션 기반 권한 확인
const session = await getServerSession(authOptions);
if (!session?.user?.id || session.user.role !== 'ADMIN') {
  return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
}

// Pattern 3: 특정 액션 - 슈퍼어드민 권한 확인 (일부 경우)
if (session.user.role !== 'ADMIN') {
  return NextResponse.json({ message: '슈퍼어드민 권한이 필요합니다.' }, { status: 403 });
}
```

### 역할 기반 권한 체크 (RBAC)

| Role | 접근 가능한 엔드포인트 | 제한사항 |
|------|----------------------|-----------|
| `ADMIN` | 모든 `/api/admin/*` 엔드포인트 | 없음 (전부 가능) |
| `MANAGER` | `/api/admin/finalize` (GET 만 가능) | POST/PATCH/DELETE 불가 |
| `USER` | 없음 (모든 엔드포인트 403) | - |

### Middleware 의존성

현재 모든 인증 로직이 **API route 내부**에 구현되어 있으며, middleware 에 의존하지 않습니다. 이는 다음을 의미합니다:

- ✅ 각 엔드포인트가 독립적으로 인증됨
- ⚠️ RBAC 로직이 route handler 내에 집중됨 (서비스 레이어로 이동 필요)
- ⚠️ 중복된 인증 체크 패턴 존재 (DRY 원칙 위반 가능성)

---

## 🏗️ 4. 비즈니스 로직 위치 분석

### 현재 구조: Route Handler 내 비즈니스 로직

```
/api/admin/route.ts (1012 lines)
├── GET handler (437 lines)
│   ├── 통계 집계 (Promise.all 병렬 실행)
│   ├── tab 기반 라우팅 (overview, users, scans, inquiries, notices 등)
│   └── 복잡한 비즈니스 로직 (MRR 계산, churn rate 등)
├── PATCH handler (318 lines)
│   ├── action 기반 if-else 체인 (updateUser, resetPassword, suspendUser 등)
│   └── 각 액션별 비즈니스 로직 (비밀번호 해싱, 로그 기록 등)
└── POST handler (207 lines)
    ├── action 기반 if-else 체인 (createNotice, createAsset, createReport)
    └── 각 액션별 생성 로직

/api/admin/scripts/route.ts (207 lines)
├── GET: 스크립트 목록 조회 + 통계 계산
├── POST: 스크립트 생성 + 중복 체크
└── PATCH/DELETE: 스크립트 수정/삭제

Total: ~1500+ lines of business logic in route handlers
```

### 문제점

1. **높은 결합도**: 비즈니스 로직이 route handler 에 의존
2. **테스트 어려움**: 통합 테스트만 가능, 단위 테스트 불가
3. **재사용성 없음**: 로직이 route 에 국한됨
4. **복잡도 집중**: 1000+ 라인의 로직이 한 파일에 집중

---

## 📡 5. API Response 구조 문서화

### 공통 응답 패턴

#### 성공 응답 (GET/POST/PATCH)

```typescript
// Pattern: 단일 엔티티 반환
{
  "user": {
    "id": "cuid...",
    "name": "홍길동",
    "email": "hong@example.com",
    "role": "USER",
    "plan": "PRO"
  }
}

// Pattern: 엔티티 목록 + 통계 반환
{
  "users": [...],
  "stats": {
    "totalUsers": 150,
    "freeUsers": 100,
    "proUsers": 30,
    "enterpriseUsers": 20,
    ...
  }
}

// Pattern: 오버라이드 반환
{
  "overrides": [...]
}
```

#### 에러 응답

```typescript
// unauthorized (403)
{
  "message": "관리자 권한이 필요합니다."
}

// validation error (400)
{
  "message": "필수 항목 누락: assetType, fileName"
}

// generic error (500)
{
  "message": "데이터를 불러오는 중 오류가 발생했습니다."
}
```

### 엔드포인트별 Response 예시

#### `/api/admin/stats`

```json
{
  "stats": {
    "totalUsers": 150,
    "totalAssets": 25,
    "planDistribution": {
      "FREE": 100,
      "PRO": 30,
      "ENTERPRISE": 20
    },
    "totalInquiries": 15,
    "pendingInquiries": 5,
    "totalNotices": 8,
    "totalScans": 45,
    "totalVulnerabilities": 120,
    "critical": 10,
    "high": 35,
    "medium": 50,
    "low": 25,
    "avgScore": 78
  }
}
```

#### `/api/admin/logs`

```json
{
  "logs": [
    {
      "id": "cuid...",
      "userId": "cuid...",
      "type": "LOGIN",
      "action": "사용자 로그인",
      "target": null,
      "ip": "192.168.1.100",
      "userAgent": "Mozilla/5.0...",
      "createdAt": "2026-06-03T10:30:00.000Z",
      "user": {
        "id": "cuid...",
        "name": "홍길동",
        "email": "hong@example.com",
        "role": "USER",
        "plan": "PRO"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 30,
    "total": 500,
    "totalPages": 17
  },
  "filters": {
    "types": [
      {"type": "LOGIN", "count": 200},
      {"type": "LOGOUT", "count": 150}
    ],
    "users": [...]
  }
}
```

#### `/api/admin/anomalies`

```json
{
  "anomalies": [
    {
      "type": "BRUTE_FORCE",
      "severity": "critical",
      "title": "의심스러운 로그인 시도",
      "description": "192.168.1.100에서 25회의 로그인 시도 (5개 계정)",
      "ip": "192.168.1.100",
      "userIds": ["cuid1", "cuid2", ...],
      "count": 25,
      "lastAt": "2026-06-03T10:35:00.000Z"
    }
  ],
  "summary": {
    "critical": 2,
    "high": 5,
    "medium": 8,
    "low": 15,
    "total": 30
  }
}
```

#### `/api/admin/health`

```json
{
  "status": "healthy",
  "uptime": 86400000,
  "responseTimeMs": 45,
  "version": "1.0.0",
  "environment": "development",
  "database": {
    "connected": true,
    "latency": 45
  },
  "users": {
    "total": 150,
    "active24h": 85
  },
  "activity": {
    "scans24h": 12,
    "totalScans": 45,
    "totalAssets": 25,
    "totalReports": 10,
    "totalDiagnostics": 30,
    "totalGapAnalyses": 75
  },
  "pending": {
    "inquiries": 5,
    "unreadNotifications": 8
  },
  "errors": {
    "recent24h": 3,
    "logs": [...]
  },
  "timestamp": "2026-06-03T10:30:00.000Z"
}
```

---

## 🔧 6. 서비스 레이어 분리 제안 사항

### 서비스 인터페이스 정의 (`src/services/admin.service.ts`)

```typescript
// ============================================================
// Admin Service Interface - 추상화된 비즈니스 로직
// ============================================================

export interface AdminService {
  // 통계 관련
  getStats(): Promise<AdminStatsResponse>;
  
  // 로그 관련
  getLogs(params: GetLogsParams): Promise<GetLogsResponse>;
  
  // 이상행위 탐지
  getAnomalies(): Promise<GetAnomaliesResponse>;
  
  // 건강 상태 체크
  getHealth(): Promise<HealthResponse>;
  
  // 사용자 관리
  getUsers(): Promise<{ users: User[], stats: AdminStats }>;
  updateUser(userId: string, plan?: Plan, role?: Role): Promise<User>;
  resetPassword(userId: string, newPassword: string): Promise<User>;
  suspendUser(userId: string, reason: string): Promise<User>;
  activateUser(userId: string): Promise<User>;
  
  // 문의사항 관리
  getInquiries(): Promise<{ inquiries: Inquiry[], stats: AdminStats }>;
  updateInquiry(id: string, answer?: string, status?: InquiryStatus): Promise<Inquiry>;
  
  // 공지사항 관리
  getNotices(): Promise<{ notices: Notice[], stats: AdminStats }>;
  updateNotice(id: string, data: Partial<Notice>): Promise<Notice>;
  createNotice(data: CreateNoticeData): Promise<Notice>;
  
  // 자산 관리
  getAssets(): Promise<{ assets: Asset[], stats: AdminStats }>;
  createAsset(data: CreateAssetData): Promise<Asset>;
  updateAsset(id: string, data: Partial<Asset>): Promise<Asset>;
  
  // 스크립트 관리
  getScripts(params?: GetScriptsParams): Promise<GetScriptsResponse>;
  createScript(data: CreateScriptData): Promise<ScanScript>;
  updateScript(scriptId: string, data: UpdateScriptData): Promise<ScanScript>;
  deleteScript(scriptId: string): Promise<void>;
  
  // 스캔 관리
  getScans(): Promise<{ scans: ScanUpload[], stats: AdminStats }>;
  
  // 문의사항 관리
  getInquiries(): Promise<{ inquiries: Inquiry[], stats: AdminStats }>;
  
  // ISMS 매뉴얼 관리
  getISMSSpecs(params?: GetISMSSpecsParams): Promise<GetISMSSpecsResponse>;
  
  // 연도별 평가 최종결제
  getFinalizations(params?: GetFinalizationsParams): Promise<GetFinalizationsResponse>;
  updateFinalization(id: string, data: UpdateFinalizationData): Promise<YearAssessmentFinalization>;
  deleteFinalization(id: string): Promise<void>;
  
  // 페이지 접근 오버라이드
  getPageAccessOverrides(): Promise<{ overrides: PageAccessOverride[] }>;
  createOrUpdatePageAccessOverride(data: CreatePageAccessOverrideData): Promise<PageAccessOverride>;
  deletePageAccessOverride(id: string): Promise<void>;
  
  // 대량 삭제
  bulkDeleteScans(data: BulkDeleteScansData): Promise<BulkDeleteScansResponse>;
  
  // 결제 관리
  approvePayment(subscriptionId: string): Promise<Subscription>;
  rejectPayment(subscriptionId: string): Promise<Subscription>;
  refundPayment(subscriptionId: string, refundReason?: string): Promise<Subscription>;
  updatePayment(subscriptionId: string, data: UpdatePaymentData): Promise<Subscription>;
  deletePayment(subscriptionId: string): Promise<{ success: true }>;
}

// ============================================================
// Response Types
// ============================================================

export interface AdminStatsResponse {
  stats: {
    totalUsers: number;
    totalAssets: number;
    planDistribution: { FREE: number; PRO: number; ENTERPRISE: number };
    totalInquiries: number;
    pendingInquiries: number;
    totalNotices: number;
    totalScans: number;
    totalVulnerabilities: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    avgScore: number;
  };
}

export interface GetLogsParams {
  page?: number;
  pageSize?: number;
  type?: string;
  userId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sortDir?: 'asc' | 'desc';
}

export interface GetLogsResponse {
  logs: ActivityLogWithUser[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  filters: { types: LogTypeCount[]; users: UserFilter[] };
}

// ... 추가 인터페이스 정의
```

### 구현 (`src/services/admin.service.impl.ts`)

```typescript
export class AdminServiceImpl implements AdminService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly authOptions: NextAuthOptions,
    private readonly telegramService: TelegramService,
    private readonly notificationService: NotificationService,
    private readonly activityLogger: ActivityLogger,
  ) {}

  async getStats(): Promise<AdminStatsResponse> {
    // 비즈니스 로직이 서비스 레이어에 집중됨
    const [
      totalUsers,
      totalAssets,
      planDistribution,
      totalInquiries,
      totalNotices,
      totalScans,
      totalVulnerabilities,
      avgScoreResult,
      pendingInquiries,
    ] = await Promise.all([...]);

    // 로직 구현...
    
    return { stats: { ... } };
  }

  async getLogs(params: GetLogsParams): Promise<GetLogsResponse> {
    // 비즈니스 로직 구현...
    return { logs: [], pagination: {}, filters: {} };
  }

  // ... 다른 메서드 구현
}
```

### Route Handler 단순화 (`src/app/api/admin/route.ts`)

```typescript
// ============================================================
// Simplified Admin Route - Only handles HTTP layer
// ============================================================

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AdminService } from '@/services/admin.service';

export async function GET(req: Request) {
  try {
    // 인증 체크만 수행
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    // 라우팅 파라미터 추출
    const { searchParams } = new URL(req.url);
    const tab = searchParams.get('tab') || 'users';

    // 서비스 레이어에 위임
    const adminService = await getAdminService(); // DI 또는 singleton
    
    switch (tab) {
      case 'overview':
        return NextResponse.json(await adminService.getOverview());
      case 'users':
        return NextResponse.json(await adminService.getUsers());
      case 'scans':
        return NextResponse.json(await adminService.getScans());
      case 'inquiries':
        return NextResponse.json(await adminService.getInquiries());
      case 'notices':
        return NextResponse.json(await adminService.getNotices());
      case 'assets':
        return NextResponse.json(await adminService.getAssets());
      // ... 다른 tabs
      default:
        return NextResponse.json(await adminService.getStats());
    }
  } catch (error) {
    console.error('Admin GET error:', error);
    return NextResponse.json(
      { message: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const body = await req.json();
    const { action } = body;

    // 서비스 레이어에 위임
    const adminService = await getAdminService();
    
    switch (action) {
      case 'updateUser':
        return NextResponse.json(await adminService.updateUser(...));
      case 'resetPassword':
        return NextResponse.json(await adminService.resetPassword(...));
      case 'suspendUser':
        return NextResponse.json(await adminService.suspendUser(...));
      // ... 다른 actions
      default:
        return NextResponse.json({ message: '알 수 없는 액션' }, { status: 400 });
    }
  } catch (error) {
    console.error('Admin POST error:', error);
    return NextResponse.json({ message: '생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const noticeId = searchParams.get('noticeId');
    const inquiryId = searchParams.get('inquiryId');
    const scanId = searchParams.get('scanId');
    const scriptId = searchParams.get('scriptId');
    const reportId = searchParams.get('reportId');
    const manualId = searchParams.get('manualId');
    const assetId = searchParams.get('assetId');

    // 서비스 레이어에 위임
    const adminService = await getAdminService();
    
    switch (true) {
      case userId:
        return NextResponse.json(await adminService.deleteUser(userId));
      case noticeId:
        return NextResponse.json(await adminService.deleteNotice(noticeId));
      case inquiryId:
        return NextResponse.json(await adminService.deleteInquiry(inquiryId));
      case scanId:
        return NextResponse.json(await adminService.deleteScan(scanId));
      case scriptId:
        return NextResponse.json(await adminService.deleteScript(scriptId));
      case reportId:
        return NextResponse.json(await adminService.deleteReport(reportId));
      case manualId:
        return NextResponse.json(await adminService.deleteManual(manualId));
      case assetId:
        return NextResponse.json(await adminService.deleteAsset(assetId));
      default:
        return NextResponse.json({ message: '삭제 대상 필요' }, { status: 400 });
    }
  } catch (error) {
    console.error('Admin DELETE error:', error);
    return NextResponse.json({ message: '삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
```

### 장점

1. **테스트 가능**: 서비스 레이어를 단위 테스트 가능
2. **재사용성**: 다른 route 에서도 재사용 가능 (예: `/api/admin/stats` 별도 endpoint)
3. **유지보수성**: 로직 변경 시 한 곳만 수정
4. **DRY 원칙**: 중복 로직 제거
5. **가독성**: Route handler 가 HTTP layer 만 담당

---

## 📊 7. 코드 품질 이슈 (as any 패턴 등)

### 발견된 문제점

#### 1. `as any` 타입 어설션

```typescript
// ❌ src/app/api/admin/logs/route.ts:53,61
where: where as any,  // type safety 없음

// ✅ 개선안
where: where as Record<string, unknown>,  // 명시적 타입
```

#### 2. 비즈니스 로직이 route handler 내부에 집중

```typescript
// ❌ src/app/api/admin/route.ts:64-1012 lines
// 모든 비즈니스 로직이 GET handler 내부에 있음

// ✅ 개선안
// 서비스 레이어로 이동 (src/services/admin.service.ts)
```

#### 3. 역할 기반 권한 체크가 middleware 에 의존하지 않음

```typescript
// ❌ 현재 - 각 route 에서 인증 체크 반복
const session = await getServerSession(authOptions);
if (!session?.user?.id || session.user.role !== 'ADMIN') {
  return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
}

// ✅ 개선안 - middleware 에서 인증 체크, route 는 비즈니스 로직만 담당
```

---

## 🎯 8. 우선순위 개선 항목

### P0 (즉시 해결)

1. **`as any` 타입 어설션 제거**
   - 파일: `src/app/api/admin/logs/route.ts` (2 곳)
   - 영향: type safety 향상

2. **서비스 레이어 분리 계획 수립**
   - 파일: `src/services/admin.service.ts`, `src/services/admin.service.impl.ts`
   - 영향: 코드 구조 개선, 테스트 가능

### P1 (단기 목표)

3. **중복 인증 체크 패턴 제거**
   - middleware 에서 인증 체크 로직 집중
   - route handler 는 비즈니스 로직만 담당

4. **에러 핸들링 일관성 개선**
   - 에러 메시지 표준화
   - 개발자용 vs 사용자용 에러 구분

### P2 (중기 목표)

5. **API 문서 자동화 (OpenAPI/Swagger)**
   - `src/services/admin.service.ts` 의 인터페이스 기반 문서 생성

6. **테스트 커버리지 향상**
   - 서비스 레이어 단위 테스트 추가
   - Integration test 설정

---

## 📝 9. 결론 및 요약

### 현재 상태

- ✅ 인증/인가 로직은 명확 (NextAuth + role 체크)
- ✅ Prisma 모델 매핑은 정확
- ✅ API response 구조는 일관성 있음
- ⚠️ 비즈니스 로직이 route handler 에 집중됨 (서비스 레이어 분리 필요)
- ⚠️ `as any` 패턴 존재 (type safety 개선 필요)

### 다음 단계

1. **서비스 레이어 추출** (`src/services/admin.service.ts`)
2. **Type 안전성 개선** (`as any` 제거)
3. **테스트 커버리지 향상**

---

## 📚 References

- Prisma Schema: `prisma/schema.prisma`
- Admin Routes: `src/app/api/admin/*`
- Auth Configuration: `src/lib/auth.ts`
- Middleware: `middleware.ts`

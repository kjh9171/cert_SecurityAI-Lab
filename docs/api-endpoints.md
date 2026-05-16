# 🔌 Phase 2: 핵심 API 엔드포인트 설계

## 📋 전체 API 구조도

```
/audit2microsaas-api
├── /api/v1/auth/*              # 인증 관련 (로그인, 로그아웃, 회원가입)
├── /api/v1/admin/*             # 관리자 전용 API
│   ├── /standards              # 인증 기준 관리
│   ├── /tc-items               # 통제항목 CRUD
│   ├── /policies               # 정책 관리
│   └── /maintenance            # 시스템 설정
├── /api/v1/user/*              # 운영자 API (Scope, 명세서 작성)
│   ├── /reports/:id/files      # 파일 업로드/다운로드
│   ├── /statements             # 운영명세서 CRUD
│   └── /evidences/:statementId # 증적자료 관리
├── /api/v1/reviewer/*          # 검토자 API
│   └── /reports/:id/review     # 보고서 검토 승인
├── /api/v1/gap-analysis/*      # 갭분석 엔진 (핵심 로직)
│   ├── /diagnose               # 진단 실행
│   ├── /analyze                # 상세 분석
│   └── /generate-report        # 보고서 생성
├── /api/v1/dashboard/*         # 대시보드 KPI
└── /api/v1/system/*            # 시스템 관리
    ├── /flows                  # 흐름도 저장/관리
    └── /risk                   # 위험 평가 관리
```

---

## 🎯 Authentication & Authorization (JWT 기반)

### 인증 엔드포인트

| 방법 | Endpoint | 역할 | 설명 |
|------|----------|------|------|
| `POST` | `/api/v1/auth/login` | Admin/Operator/Reviewer | 이메일 + 비밀번호 로그인 |
| `POST` | `/api/v1/auth/logout` | 모든 역할 | 토큰 무효화 |
| `POST` | `/api/v1/auth/refresh` | - | 액세스 토큰 갱신 |
| `GET` | `/api/v1/user/me` | 운영자 | 사용자 정보 및 권한获取 |

### 역할 기반 접근 제어 (RBAC)

```typescript
// Middleware 예시
export function checkRole(allowedRoles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = await getUserFromToken(req);
    
    if (!user || !allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: '권한 없음' });
    }
    
    req.user = user;
    next();
  };
}

// 역할별 권한 마트릭스
const PERMISSIONS = {
  ADMIN: ['standards:crud', 'tc-items:crud', 'reports:generate', 'users:manage'],
  OPERATOR: ['statements:crud', 'evidences:upload', 'gap-analysis:execute'],
  REVIEWER: ['reports:review']
};
```

---

## 📊 Admin API (관리자용)

### 인증 기준 관리

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/admin/standards` | Admin | ISMS-P 기준 업로드 (JSON/XML) |
| `GET` | `/api/v1/admin/standards` | Admin | 모든 기준 목록 조회 |
| `GET` | `/api/v1/admin/standards/:id` | Admin | 특정 기준 상세 조회 |
| `PUT` | `/api/v1/admin/standards/:id` | Admin | 기준 수정 |
| `DELETE` | `/api/v1/admin/standards/:id` | Admin | 기준 삭제 |

### 통제항목 관리

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/admin/tc-items` | Admin | TC 항목 생성 (관리체계, 보호대책 등) |
| `GET` | `/api/v1/admin/tc-items` | Admin | TC 항목 목록 조회 |
| `PUT` | `/api/v1/admin/tc-items/:id` | Admin | TC 항목 수정 |
| `DELETE` | `/api/v1/admin/tc-items/:id` | Admin | TC 항목 삭제 |

### 정책 관리

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/admin/policies` | Admin | 이용약관/개인정보처리방침 생성 |
| `GET` | `/api/v1/admin/policies` | Admin | 모든 정책 목록 조회 |
| `PUT` | `/api/v1/admin/policies/:id` | Admin | 정책 수정 (버전 관리 포함) |

---

## 📝 User API (운영자용 - 운영명세서 작성)

### Report Management

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `GET` | `/api/v1/user/reports/:id/files` | Operator | 파일 목록 조회 |
| `POST` | `/api/v1/user/reports/:id/files` | Operator | 파일 업로드 (multipart/form-data) |
| `DELETE` | `/api/v1/user/reports/:id/files/:fileId` | Operator | 파일 삭제 |

### Operation Statement CRUD

**Create Operation Statement**

```typescript
// POST /api/v1/user/statements
interface CreateStatementRequest {
  year: number;
  field: '관리체계' | '보호대책' | '개인정보처리';
  item: string;       // 예: "1.1 관리체계 기반 마련"
  detail: string;     // 예: "1.1.1 경영진의 참여"
  
  // 사용자 입력 필드
  operationStatus: 'Y' | 'N' | 'NA';
  certType: 'ISMS' | 'ISMS-P' | 'ISMS&ISMS-P';
  operationDetail?: string;
  nonSelectReason?: string;
  relatedDocs?: string;
  evidenceRecord?: string;
}

// Response
interface CreateStatementResponse {
  id: string;
  // 입력 필드 + createdAt, updatedAt
}
```

**Get All Statements (Year별)**

```typescript
// GET /api/v1/user/statements?year=2026&field=관리체계
interface ListStatementsResponse {
  statements: Array<{
    id: string;
    field: string;
    item: string;
    detail: string;
    operationStatus: 'Y' | 'N' | 'NA';
    certType: string;
    createdAt: Date;
  }>;
}
```

**Update Statement**

```typescript
// PUT /api/v1/user/statements/:id
interface UpdateStatementRequest {
  operationStatus?: 'Y' | 'N' | 'NA';
  operationDetail?: string;
  nonSelectReason?: string;
  relatedDocs?: string;
  evidenceRecord?: string;
}
```

### Evidence Management

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/user/evidences/:statementId` | Operator | 증적자료 업로드 |
| `GET` | `/api/v1/user/evidences/:statementId/files` | Operator | 증적 파일 목록 조회 |
| `DELETE` | `/api/v1/user/evidences/:statementId/files/:fileId` | Operator | 증적 삭제 |

---

## 🧠 Gap Analysis Engine (핵심 로직)

### 진단 실행 (Step 1~4 전체 프로세스)

```typescript
// POST /api/v1/gap-analysis/diagnose
interface DiagnoseRequest {
  userId: string;
  year: number;
  scope?: string; // 분석 범위
  
  // 업로드된 파일 목록
  reportFiles?: string[]; // reportId 배열
}

interface DiagnoseResponse {
  status: 'COMPLETED' | 'FAILED';
  summary: {
    totalItems: number;
    compliantCount: number;
    partialCount: number;
    nonCompliantCount: number;
    overallScore?: number;
  };
  
  // Step 1 결과
  step1: {
    infoFlowDiagram: string;      // Mermaid 코드
    dataFlowDiagram: string;
    assetInventory: AssetItem[];
  };
  
  // Step 2 결과 (진단표)
  step2: ComplianceMatrix[];
  
  // Step 3 결과 (위험 평가)
  step3: {
    totalGaps: number;
    riskDistribution: {
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
    maxRiskItem?: RiskAssessment; // 가장 높은 위험 항목
  };
  
  // Step 4 결과 (개선 계획)
  step4: ActionPlan[];
  
  // 전체 보고서
  fullReport: GapAnalysisReport;
}
```

### 상세 분석 (Step-by-Step)

**Step 1: 현황 및 흐름 분석**

```typescript
// POST /api/v1/gap-analysis/analyze/step1
interface AnalyzeStep1Request {
  userId: string;
  year: number;
  scope?: string;
}

interface Step1Response {
  status: 'COMPLETED';
  
  infoFlowDiagram: string; // Mermaid 코드
  dataFlowDiagram: string;
  
  assetInventory: Array<{
    id: string;
    name: string;
    type: AssetType;
    owner: string;
    criticality: AssetCriticality;
    description?: string;
  }>;
}
```

**Step 2: 인증 기준 대비 진단**

```typescript
// POST /api/v1/gap-analysis/analyze/step2
interface Step2Response {
  status: 'COMPLETED';
  complianceMatrix: Array<{
    controlArea: string;      // 통제영역
    controlItem: string;      // 통제항목
    controlPurpose: string;   // 통제 목적
    standard: string;         // ISMS-P 기준 내용
    currentStatus: string;    // 현재 운영 현황
    assessment: 'Compliant' | 'Partial' | 'Non-Compliant' | 'N/A';
    score?: number;           // 점수 (0-100)
    remarks?: string;         // 비고
  }>;
}
```

**Step 3: 위험 평가**

```typescript
// POST /api/v1/gap-analysis/analyze/step3
interface Step3Response {
  status: 'COMPLETED';
  
  riskAssessments: Array<{
    controlArea: string;
    controlItem: string;
    gapDescription: string;
    
    // 위험 평가 필드
    riskScore: number;      // 0-100 (잔여 위험 점수)
    likelihood: LikelihoodEnum;
    impact: ImpactEnum;
    
    // 상세 정보
    threatVector?: string;
    vulnerability?: string;
    assetCriticality?: AssetCriticality;
    
    riskCategory: RiskCategory;
  }>;
  
  summary: {
    totalGaps: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    overallRiskScore: number;
    maxRiskItem?: RiskAssessment; // 가장 높은 위험 항목
  };
}
```

**Step 4: 개선 계획 수립**

```typescript
// POST /api/v1/gap-analysis/analyze/step4
interface Step4Response {
  status: 'COMPLETED';
  
  actionPlans: Array<{
    id: string;
    controlArea: string;
    controlItem: string;
    
    // 계획 필드
    actionCategory: '정책' | '기술' | '프로세스' | '교육';
    actionType: string;      // 시스템 도입/정책개정 등
    title: string;
    description: string;
    targetStatus?: string;
    
    // 담당 및 기한
    ownerName?: string;
    ownerDepartment?: string;
    dueDate: Date;
    priority: number;        // 1(최우선) ~ 3
    
    status: ActionStatus;
    progressPercent?: number;
  }>;
}
```

### 통합 보고서 생성

```typescript
// POST /api/v1/gap-analysis/generate-report
interface GenerateReportRequest {
  userId: string;
  year: number;
  scope?: string;
  title?: string;
}

interface GenerateReportResponse {
  reportId: string;
  status: 'COMPLETED';
  
  // Step 1~4 결과 포함
  step1Result: Step1Response;
  step2Result: Step2Response;
  step3Result: Step3Response;
  step4Result: Step4Response;
  
  // 보고서 메타데이터
  summary: string;          // 관리자 요약
  executiveSummary?: string; // CEO/executive용 요약
  overallScore?: number;
}

// 다운로드 (PDF/JSON)
// GET /api/v1/gap-analysis/reports/:reportId/download?format=pdf|json
```

---

## 👁️ Reviewer API (검토자용)

### 보고서 검토 승인

```typescript
// POST /api/v1/reviewer/reports/:gapReportId/review
interface ReviewRequest {
  reviewerName: string;
  
  // Gap 항목별 평가
  itemEvaluations: Array<{
    gapItemId: string;
    comment: string;
    status: 'APPROVED' | 'REJECTED' | 'COMMENT';
  }>;
  
  overallScore?: number;      // 0-100 (종합 점수)
}

interface ReviewResponse {
  reviewId: string;
  status: 'COMPLETED';
  
  reviewLog: ReviewLog;       // 저장된 검토 이력
  updatedReport: GapAnalysisReport;
}
```

---

## 📊 Dashboard API (KPI 및 통계)

### 관리자 대시보드

```typescript
// GET /api/v1/dashboard/admin
interface AdminDashboardResponse {
  overview: {
    totalUsers: number;
    totalReports: number;
    totalGapsIdentified: number;
    totalActionsPending: number;
  
    riskDistribution: {
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  };
  
  recentActivity: ReportStatus[]; // 최근 활동
  
  complianceScore: number;       // 전체 준수율 (%)
}

// GET /api/v1/dashboard/user/:userId
interface UserDashboardResponse {
  myReports: GapAnalysisReport[];
  pendingActions: ActionPlan[];
  upcomingDeadlines: Array<{
    actionPlan: ActionPlan;
    daysRemaining: number;
  }>;
}
```

### 운영자 대시보드

```typescript
// GET /api/v1/dashboard/user/:userId/statements/completion-rate
interface CompletionRateResponse {
  totalItems: number;
  completedItems: number;
  completionRate: number;      // 완료율 (%)
  
  byField: Array<{
    field: string;
    total: number;
    completed: number;
    rate: number;
  }>;
}
```

---

## 📁 파일 관리 API

### 업로드 및 다운로드

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/user/reports/:reportId/files` | 모든 역할 | 파일 업로드 (multipart/form-data) |
| `GET` | `/api/v1/user/reports/:reportId/files/:fileId/download` | 소유자 | 파일 다운로드 |
| `DELETE` | `/api/v1/user/reports/:reportId/files/:fileId` | 소유자 | 파일 삭제 |

### 파일 제한 (Admin)

```typescript
// GET /api/v1/admin/files/usage-limits
interface UsageLimitsResponse {
  maxFileSize: number;         // 최대 파일 크기 (bytes)
  maxUploadsPerReport: number; // 보고서당 최대 업로드 개수
  allowedFileTypes: string[];  // 허용된 MIME 타입
}
```

---

## 🔍 시스템 API

### 흐름도 관리

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/system/flows` | Admin | Mermaid 흐름도 저장 |
| `GET` | `/api/v1/system/flows` | Admin | 모든 흐름도 목록 조회 |
| `DELETE` | `/api/v1/system/flows/:id` | Admin | 흐름도 삭제 |

### 위험 평가 관리 (Admin)

```typescript
// POST /api/v1/system/risk/assessments/manual
interface ManualRiskAssessmentRequest {
  gapItemId: string;
  
  riskScore: number;           // 잔여 위험 점수 (0-100)
  likelihood: LikelihoodEnum;
  impact: ImpactEnum;
  
  threatVector?: string;
  vulnerability?: string;
  assetCriticality?: AssetCriticality;
}

// GET /api/v1/system/risk/dashboard
interface RiskDashboardResponse {
  totalAssessments: number;
  riskDistribution: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  
  topRiskItems: Array<{
    gapItemId: string;
    controlArea: string;
    controlItem: string;
    riskScore: number;
    likelihood: LikelihoodEnum;
    impact: ImpactEnum;
  }>;
}
```

---

## 📝 Operation Evidence Management API

### 증적자료 관리

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/user/evidences/:statementId` | Operator | 증적 자료 업로드 |
| `GET` | `/api/v1/user/evidences/:statementId/files` | Operator | 증적 파일 목록 조회 |
| `DELETE` | `/api/v1/user/evidences/:statementId/files/:fileId` | Owner | 증적 삭제 |

### 증적 검증 (Admin)

```typescript
// GET /api/v1/admin/evidences/verification-limits
interface VerificationLimitsResponse {
  maxFileSize: number;
  allowedFileTypes: string[];
  maxUploadsPerStatement: number;
}
```

---

## 📊 Gap Analysis Items & Control Status

### 통제 항목 관리 (Admin)

| 방법 | Endpoint | 역할 | Description |
|------|----------|------|-------------|
| `POST` | `/api/v1/admin/control-categories` | Admin | 제어범주 생성 |
| `GET` | `/api/v1/admin/control-categories` | Admin | 범주 목록 조회 |
| `DELETE` | `/api/v1/admin/control-categories/:id` | Admin | 범주 삭제 |

### Control Item CRUD (Admin)

```typescript
// POST /api/v1/admin/control-items
interface CreateControlItemRequest {
  categoryId: string;
  name: string;
  standard?: string;
  description?: string;
  order: number;
}

// GET /api/v1/admin/control-items?categoryId=:id&isActive=true
interface ListControlItemsResponse {
  items: Array<{
    id: string;
    categoryId: string;
    name: string;
    standard?: string;
    description?: string;
    order: number;
    isActive: boolean;
  }>;
}
```

### 사용자 통제 항목 상태 (Operator)

```typescript
// POST /api/v1/user/control-statuses/:controlId
interface UpdateControlStatusRequest {
  status: '수립' | '준비중' | '실행' | '검토';
  evidence?: string;
  note?: string;
}

// GET /api/v1/user/control-statuses?controlId=:id&status=수립
interface ListControlStatusesResponse {
  statuses: Array<{
    id: string;
    userId: string;
    controlId: string;
    status: string;
    evidence?: string;
    note?: string;
    reviewedAt?: Date;
  }>;
}
```

---

## 🔐 Security & Rate Limiting

### 보안 정책

```typescript
// CORS 설정 (Next.js)
export const corsOptions = {
  origin: (origin: string | boolean, callback: Callback) => {
    if (origin === false) return callback(new Error('No CORS allowed'));
    
    const allowedOrigins = [
      'https://audit2microsaas.com',
      process.env.NEXT_PUBLIC_ADMIN_URL,
      process.env.NEXT_PUBLIC_OPERATOR_URL,
    ];
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS not allowed'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400, // 24 hours
};

// Rate Limiting (express-rate-limit)
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                 // 총 100 request
  message: 'Too many requests from this IP'
});

// Gap Analysis Rate Limit (사용자당 제한)
export const gapAnalysisRateLimiter = rateLimit({
  windowMs: 30 * 24 * 60 * 60 * 1000, // 30 days
  max: 5,                          // 월 5 회 진단
  keyGenerator: (req) => req.user?.userId || req.ip
});
```

### JWT Token 구조

```typescript
interface JWTPayload {
  sub: string;           // userId
  email: string;
  role: Role;            // ADMIN | OPERATOR | REVIEWER
  permissions: string[]; // 권한 목록
  
  // 플랜 정보 (무료 사용자용)
  planType?: PlanType;
  diagnosisCount?: number;
  maxDiagnosisCount?: number;
}
```

---

## 📝 Error Responses

### 공통 에러 구조

```typescript
interface ApiError {
  error: {
    code: string;           // 예: "UNAUTHORIZED", "FORBIDDEN"
    message: string;        // 인간독해 가능 메시지
    details?: object;       // 추가 정보 (선택)
  };
  stack?: string;          // 개발용 에러 스택
}

// HTTP Status Codes
const ERROR_CODES = {
  UNAUTHORIZED: 'UNAUTHORIZED',      // 401 - 인증 실패
  FORBIDDEN: 'FORBIDDEN',            // 403 - 권한 없음
  NOT_FOUND: 'NOT_FOUND',            // 404 - 리소스 없음
  VALIDATION_ERROR: 'VALIDATION_ERROR', // 422 - 유효성 오류
  RATE_LIMITED: 'RATE_LIMITED',      // 429 - 속도 제한
  INTERNAL_ERROR: 'INTERNAL_ERROR'    // 500 - 서버 에러
};
```

---

## 📊 Pagination & Filtering

### 기본 Pagination 구조

```typescript
interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    perPage: number;
    totalPages: number;
  };
}

// Query Parameters
interface PaginationQuery {
  page?: number;           // 기본값: 1
  limit?: number;          // 기본값: 20, 최대 100
  sortBy?: string;         // default: createdAt DESC
  sortOrder?: 'asc' | 'desc';
}
```

### Filtering Examples

```typescript
// 운영명세서 필터링
GET /api/v1/user/statements?year=2026&field=관리체계&status=Y,N,NA
// Query Params:
// - year: 2025|2026
// - field: 관리체계 | 보호대책 | 개인정보처리 (선택)
// - status: Y|N|NA (여러 개 가능)
// - sortBy: createdAt|updatedAt
// - sortOrder: asc|desc

// Gap Analysis 필터링
GET /api/v1/gap-analysis/reports?year=2026&status=DRAFT,REVIEWING,APPROVED
```

---

## 📋 Request/Response Examples

### Example 1: Operation Statement Create

**Request:**

```bash
POST /api/v1/user/statements
Content-Type: application/json
Authorization: Bearer <TOKEN>

{
  "year": 2026,
  "field": "관리체계",
  "item": "1.1 관리체계 기반 마련",
  "detail": "1.1.1 경영진의 참여",
  
  "operationStatus": "Y",
  "certType": "ISMS-P",
  "operationDetail": "경영진이 ISMS 구축을 위해 예산과 인력을 할당하였습니다.",
  "relatedDocs": "정보보호관리체계 운영규정_v1.0.pdf",
  "evidenceRecord": "정책 문서, 회의록"
}
```

**Response:**

```json
{
  "id": "uuid-1234",
  "year": 2026,
  "field": "관리체계",
  "item": "1.1 관리체계 기반 마련",
  "detail": "1.1.1 경영진의 참여",
  "description": "정보보호관리체계의 수립 및 운영을 위한 조치사항",
  "operationStatus": "Y",
  "certType": "ISMS-P",
  "operationDetail": "경영진이 ISMS 구축을 위해 예산과 인력을 할당하였습니다.",
  "nonSelectReason": null,
  "relatedDocs": "정보보호관리체계 운영규정_v1.0.pdf",
  "evidenceRecord": "정책 문서, 회의록",
  "createdAt": "2024-05-16T10:30:00.000Z",
  "updatedAt": "2024-05-16T10:30:00.000Z"
}
```

---

## 🚀 Next Steps

Phase 2 API 설계 완료 후 다음 단계:

1. **Next.js API Routes 구현** - 각 엔드포인트별 핸들러 작성
2. **Prisma Service Layer** - 비즈니스 로직 추상화
3. **Validation Schemas (Zod)** - 요청 데이터 검증
4. **Middleware Implementation** - 인증, 권한 체크, 로깅
5. **Error Handling & Logging** - 중앙 집중식 에러 처리

---

## 📎 Appendix: Type Definitions

```typescript
// 주요 타입 정의
type Role = 'ADMIN' | 'OPERATOR' | 'REVIEWER';
type LikelihoodEnum = 'LOW' | 'MEDIUM' | 'HIGH';
type ImpactEnum = 'LOW' | 'MEDIUM' | 'HIGH';
type RiskCategory = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
type Treatment = 'ACCEPT' | 'MITIGATE' | 'TRANSFER' | 'AVOID';
type ActionStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
type DiagramType = 'INFO_FLOW' | 'DATA_FLOW' | 'PROCESS_FLOW' | 'ASSET_FLOW';
type ReportStatus = 'DRAFT' | 'REVIEWING' | 'APPROVED' | 'PUBLISHED';
type AssetCriticality = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
type ReviewType = 'INTERNAL' | 'EXTERNAL' | 'AUDIT';
type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMMENT';
```

---

**Phase 2 완료!** ✅ 다음 단계는 실제 API 구현입니다.
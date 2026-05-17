# 로그 모니터링 페이지 - 클릭 행위 추적 시스템 구현 완료

## 변경 사항

### 1. 새로운 파일 추가

#### `/src/lib/system-logger.ts`
시스템 레벨 이벤트 기록을 위한 유틸리티 함수 추가:
- `logSystem()`: 시스템 로그 생성
- `getSystemLogs()`: 시스템 로그 조회
- 레벨 및 카테고리 지원 (INFO, WARN, ERROR, DEBUG)

#### `/src/lib/activity-logger.ts` (업데이트)
활동 로그 기록 기능을 강화:
- `getClickTrackingLogs()`: 클릭 추적 로그 전용 조회 함수 추가
- 에러 처리 개선
- 메타데이터 자동 기록 (recordedAt)

### 2. 프론트엔드 변경 (`/src/app/(admin)/admin/logs/page.tsx`)

#### 상태 관리 개선
- `clickTracking` 상태 추가: 모든 클릭 이벤트의 진행 상황 추적
- 시각적 피드백 제공 (pending → success)

#### 클릭 이벤트 추적
모든 상호작용에서 클릭 기록:
1. **로그 항목 클릭** (VIEW): 로그 상세보기 시
2. **새로고침 버튼** (REFRESH): 페이지 새로고침 시
3. **다운로드 버튼** (DOWNLOAD): 로그 내보내기 시
4. **텔레그램 알림 버튼** (TELEGRAM_ALERT): 알림 발송 시

#### 시각적 피드백
- 클릭 중: `<RefreshCw />` 아이콘 회전 애니메이션 + "기록 중..." 배지
- 기록 완료: `<CheckCircle2 />` 아이콘 + "기록됨" 배지
- 실시간 상태 표시 (각 로그 항목별 독립적)

### 3. 백엔드 API (`/src/app/api/admin/logs/click/route.ts`)

기존 기능 유지:
- ADMIN/SUPER_ADMIN 권한 확인
- Prisma를 통한 `activityLog` 테이블 기록
- 메타데이터 포함 (action, logId, logType 등)

## 동작 방식

### 클릭 추적 흐름
```
1. 사용자가 로그 항목을 클릭하면
   ↓
2. 프론트엔드가 /api/admin/logs/click 에 POST 요청
   - Body: { action: 'VIEW', logId: '...', logType: 'ACTIVITY' }
   ↓
3. 백엔드에서 인증 및 권한 확인
   ↓
4. activity-logger.logActivity() 호출
   ↓
5. Prisma 로 activityLog 테이블에 기록
   - userId, userName, userEmail 포함
   - actionType: 'LOG_VIEW'
   - metadata: { logId, logType, action, recordedAt }
   ↓
6. 프론트엔드에서 1 초 후 "기록됨" 상태 표시
```

### 시스템 로그 기록
시스템 이벤트 (API 호출, 페이지 로딩 등) 에는 `logSystem()` 함수 사용:
- `/src/lib/system-logger.ts` 의 `logSystem()` 호출
- 레벨 및 카테고리 지정

## 데이터베이스 스키마

### activity_logs 테이블
```sql
CREATE TABLE "activity_logs" (
  id UUID PRIMARY KEY,
  userId TEXT,
  userName TEXT,
  userEmail TEXT,
  actionType TEXT,
  targetResource TEXT,
  targetId TEXT,
  ipAddress TEXT,
  userAgent TEXT,
  method TEXT,
  statusCode INTEGER,
  metadata JSONB,
  createdAt TIMESTAMP DEFAULT NOW()
);
```

### system_logs 테이블
```sql
CREATE TABLE "system_logs" (
  id UUID PRIMARY KEY,
  level TEXT,
  category TEXT,
  message TEXT,
  userId TEXT,
  userName TEXT,
  ipAddress TEXT,
  userAgent TEXT,
  metadata JSONB,
  createdAt TIMESTAMP DEFAULT NOW()
);
```

## 테스트 방법

1. `/admin/logs` 페이지에서 로그 항목 클릭
2. 새로고침 버튼 클릭
3. 다운로드 버튼 클릭
4. 텔레그램 알림 버튼 (ERROR/WARN 로그) 클릭
5. 각 클릭 시 "기록 중..." → "기록됨" 상태 확인

## 기록되는 행동 유형

| 행동 | actionType | targetResource | 예시 |
|------|------------|----------------|------|
| 로그 상세보기 | LOG_VIEW | LOG_ENTRY | `/admin/logs/123` 클릭 |
| 새로고침 | REFRESH | DASHBOARD | 새로고침 버튼 |
| 다운로드 | DOWNLOAD | EXPORT | 로그 내보내기 버튼 |
| 알림 발송 | TELEGRAM_ALERT | ALERT | 벨 아이콘 클릭 |

## 향후 개선 사항

1. **클릭 히트율 분석**: 특정 로그 항목의 조회 빈도 추적
2. **이벤트 스트리밍**: 실시간 클릭 이벤트 WebSocket 으로 전송
3. **사용자 행동 패턴 분석**: 자주 보는 로그 항목 식별
4. **경고 규칙**: 특정 행동 패턴 감지 (예: 짧은 시간 내 여러 로그 클릭)

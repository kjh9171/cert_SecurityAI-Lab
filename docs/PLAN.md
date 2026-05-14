# 🚀 Audit2MicroSaaS 전면 개선 계획 (PLAN.md)

> **작성자:** 코서트 부장  
> **일자:** 2026-05-14

---

## 1. 현황 분석

### 발견된 버그 및 문제점

| # | 항목 | 문제 | 원인 |
|---|------|------|------|
| 1 | **관리자 유저 페이지** | 본인 정보가 목록에 없고, 사용자 추가 불가 | 본인 식별 로직 부재, 사용자 생성 API/UI 없음 |
| 2 | **게시판 답변** | `[비밀번호 초기화 요청]` 제목만 답변 가능 | reply 버튼 조건이 특정 title에만 국한됨 |
| 3 | **결제 관리** | 관리자가 수동으로 PREMIUM 설정해도 DB 미동기 | planType 업데이트 API 없음 |
| 4 | **갭분석 페이지** | 비즈니스(Business) 갭분석이라 ISMS-P 통제항목과 무관 | GAP_CATEGORIES가 마케팅/자금/인력 등 business 중심 |
| 5 | **운영명세서** | 문서 생성 페이지에만 있고 전용 페이지 없음 | OP_STATEMENT는 Document 타입 중 하나일 뿐 |
| 6 | **통제항목 관리** | 관리자가 통제항목 추가/수정/삭제 불가 | DB 모델 및 API 부재 |

---

## 2. 목표

1. **즉시 버그 수정** — 유저페이지, 게시판 답변, 결제 동기화
2. **DB 스키마 확장** — 통제항목(ControlItem) + 사용자 현황(UserControlStatus) 모델 신규 생성
3. **ISMS-P 기반 갭분석** — 비즈니스 갭분석 → ISMS-P 통제항목 갭분석으로 전환
4. **운영명세서 전용 페이지** — 갭분석과 연동된 운영명세서 페이지 신설
5. **관리자 통제항목 CRUD** — 카테고리 + 항목 추가/수정/삭제 관리 페이지
6. **사용자 이용현황** — 각 통제항목별 상태, 증적, 메모 기록/관리

---

## 3. 수정 파일 목록

### 버그 수정 (Priority: HIGH)

| 파일 | 수정 내용 |
|------|----------|
| `src/app/(admin)/admin/users/page.tsx` | 사용자 추가 모달, 본인 표시 |
| `src/app/api/admin/users/route.ts` | POST (사용자 생성) 핸들러 추가 |
| `src/app/(admin)/admin/boards/page.tsx` | reply 버튼 조건 완화 (QNA 전체 + 문의 게시글) |
| `src/app/(admin)/admin/payments/page.tsx` | 사용자 플랜 직접 변경 버튼 추가 |
| `src/app/api/admin/payments/[id]/route.ts` | plan 변경 엔드포인트 추가 |

### DB 스키마 (Priority: HIGH)

| 파일 | 수정 내용 |
|------|----------|
| `prisma/schema.prisma` | `ControlCategory`, `ControlItem`, `UserControlStatus` 모델 추가 |

### API 신규 생성 (Priority: HIGH)

| 파일 | 내용 |
|------|------|
| `src/app/api/admin/controls/categories/route.ts` | 카테고리 CRUD |
| `src/app/api/admin/controls/categories/[id]/route.ts` | 카테고리 단건 CRUD |
| `src/app/api/admin/controls/items/route.ts` | 통제항목 CRUD |
| `src/app/api/admin/controls/items/[id]/route.ts` | 통제항목 단건 CRUD |
| `src/app/api/controls/route.ts` | 사용자 통제항목 현황 조회 |
| `src/app/api/controls/[id]/route.ts` | 사용자 통제항목 현황 업데이트 |

### 페이지 신규/수정 (Priority: HIGH)

| 파일 | 내용 |
|------|------|
| `src/app/(admin)/admin/controls/page.tsx` | 관리자 통제항목 관리 페이지 |
| `src/app/(dashboard)/gap-analysis/page.tsx` | ISMS-P 기반 갭분석으로 전면 개선 |
| `src/app/(dashboard)/operation-statement/page.tsx` | 운영명세서 전용 페이지 신설 |

### 네비게이션 업데이트 (Priority: MEDIUM)

| 파일 | 내용 |
|------|------|
| `src/app/(admin)/layout.tsx` | 사이드바에 '통제항목 관리' 메뉴 추가 |
| `src/app/(dashboard)/layout.tsx` | 사이드바에 '운영명세서' 메뉴 추가 |

---

## 4. DB 스키마 설계

```prisma
model ControlCategory {
  id          String   @id @default(uuid())
  name        String
  description String?
  order       Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  items       ControlItem[]
  @@map("control_categories")
}

model ControlItem {
  id          String   @id @default(uuid())
  categoryId  String
  name        String
  standard    String?
  description String?
  order       Int      @default(0)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  category    ControlCategory @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  userStatuses UserControlStatus[]
  @@map("control_items")
}

model UserControlStatus {
  id        String   @id @default(uuid())
  userId    String
  controlId String
  status    String   @default("수립")
  evidence  String?
  note      String?
  reviewedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  control   ControlItem @relation(fields: [controlId], references: [id], onDelete: Cascade)
  @@unique([userId, controlId])
  @@map("user_control_statuses")
}
```

---

## 5. 로직 흐름

```
[관리자]
  └─ /admin/controls
       ├─ 카테고리 목록 조회/생성/수정/삭제
       └─ 통제항목 목록 조회/생성/수정/삭제
       
[사용자]
  ├─ /gap-analysis
  │    ├─ ISMS-P 통제항목 기반 갭분석 (현재수준/목표수준 설정)
  │    └─ 연도별 갭분석 보고서 저장/조회
  │
  └─ /operation-statement
       ├─ 통제항목별 운영 현황 (이행율/증적/담당자)
       └─ 상태: 수립 → 문서화 → 이행 → 모니터링 → 개선
```

---

## 6. 보안 리스크

| 리스크 | 대응 |
|--------|------|
| 관리자만 통제항목 CRUD 가능 | API단 role 체크 (`ADMIN`/`SUPER_ADMIN`) |
| 사용자 현황은 본인만 수정 가능 | userId 비교 검증 |
| SQL Injection | Prisma ORM 사용으로 방어 |
| XSS | React 기반, 자동 escaping |

---

## 7. 마이그레이션 전략

1. 기존 `GapReport` 모델은 유지 (하위호환)
2. 신규 `ControlCategory` + `ControlItem` 생성 시 ISMS-P 기본 데이터 시드
3. 기존 갭분석 페이지는 새 탭으로 추가 (기존 데이터 보존)
4. `UserControlStatus`는 빈 테이블로 시작, 사용자가 작성 시 생성

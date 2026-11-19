# AI GRC 확장 아키텍처 계획 (spec → 기존 audit2microsaas 매핑)

> 원격지 명세서(AI 에이전트 기반 GRC 자동화, ISMS-P/ISO 27001)를 그린필드 FastAPI 스택으로 재작성하는 대신,
> 현재의 **Next.js 14 + Prisma + PostgreSQL 16 + Gemini** 모놀리스를 유지하면서 명세의 아키텍처 원칙을 점진적으로 이식한다.
> 원칙: (1) 멀티테넌트 격리, (2) 근거 기반(grounded) 준수 판정 — 환각 금지, (3) 외부 LLM 호출 전 PII 마스킹 + 로컬 LLM 스위치 가능, (4) 비파괴 스캔만.

## 1. 명세 스택 → 기존 코드베이스 매핑

| 명세 구성요소 | 결정 | 기존 자산 |
|---|---|---|
| Next.js 15 + Shadcn/React Flow | **유지**: Next.js 14 유지(업그레이드 별도 과제). React Flow 미도입 — 토폴로지는 기존 `NetworkTopology` + 텍스트 DFD로 대체 | `src/app/(app)`, tailwind, recharts |
| FastAPI + Celery + Redis | **이식하지 않음**. 모듈러 모놀리스 유지. 비동기/큐는 필요 시 Route Handler + `ioredis`/DB 폴링으로 구현. 장기 스캔은 기존 `ScanUpload` 흐름 확장 | `src/lib/rate-limit.ts`, `src/lib/redis.ts` |
| LangGraph Supervisor + Worker | TS 레벨 오케스트레이터로 구현: `SupervisorService` → 전문 핸들러(ScanTriage, GapAuditor, PolicyWriter, RiskPackager). HITL 체크포인트는 명시적 `needsReview` 상태로 모델링 | Gemini via `src/lib/ai.ts` |
| LlamaIndex Hybrid RAG (BM25+Dense) | **Phase A**: DB 풀텍스트(`ILIKE` + Prisma) + 통제항목 메타데이터 필터로 "검색→인용→판정" 강제. **Phase B**: pgvector 확장 권장 시 raw SQL `embedding` 컬럼 추가(마이그레이션으로 반영) | `ISMSControl`, `KisaControl`, `VulnISMSMapping` |
| LiteLLM 게이트웨이 | `src/lib/llm/gateway.ts` — provider 추상화(GEMINI | OLLAMA | OPENAI_COMPAT) + `maskPII()` 전처리기. 현재 Gemini 단일 호출을 전면 대체하지 않고, 신규 에이전트 경로에만 적용 후 점진 이관 | `src/lib/ai.ts` |
| Nuclei/Nmap/OpenSCAP/Trivy/Prowler | 현재의 **업로드 기반** 진단 유지 + 규칙: `safe_mode` 플래그/비파괴 템플릿만 허용하는 스캐너 설정 레이어 추가. 원격 실행은 후속 과제 | `ScanUpload`, `scripts/seed-scripts.ts` |
| PostgreSQL 16 + pgvector | pgvector는 옵션. 없으면 키워드 검색으로 degrade. 증적 파일은 기존 비공개 `UPLOAD_DIR` 사용(MinIO는 온프 remise 패키지 시 도입 검토) | `uploads/evidence`, `src/app/api/uploads/evidence/[...path]/route.ts` |
| Keycloak/Auth.js + RBAC | NextAuth v4 유지. 테넌트 = `Organization`. 모든 쿼리에 `organizationId` 스코핑 강제 | `Organization`, `OrganizationMember`, `src/lib/auth.ts`, `src/middleware.ts` |
| MinIO 암호화 증적 | 기존 파일 스토리지 + 접근제어 유지. 심사 패키지 ZIP은 `src/lib/pdf-export.ts` 패턴으로 생성 | `src/lib/pdf-export.ts` |

## 2. 테넌시 모델 (확정 — 2026-11-19 스키마 검증 완료)

- **테넌트 루트 = `Organization`**. `User` 는 `OrganizationMember` 로 소속(`OWNER/ADMIN/MEMBER/VIEWER/AUDITOR`).
- **현황**: `organizationId` 는 `Asset`/`ScanUpload` 에 nullable로만 존재하고 **도메인 라우트 어디서도 필터/쓰기에 사용되지 않음**(사실상 dead scoping). 모든 평가 데이터는 `userId`-스코프. `tenantId` 는 코드베이스에 0건.
- **`Evidence`/`PolicyDocument`/`RiskAssessment` 모델 없음** — 증적은 레코드의 URL 문자열 + 비공개 `UPLOAD_DIR` 파일, 정책서는 `OperationManual`/`ManualVersion`, 위험평가는 `Evaluation`의 CIA 필드에 ad-hoc.
- **격리 규칙(확정)**: 신규 테이블은 `organizationId String?` 필수 스코프로 추가(기존 개인 워크스페이스 호환). 모든 신규 서비스/API는 `organizationId`(또는 개인 워크스페이스 시 `userId`)를 필수 인자로 받는 리포지토리 함수만 노출. 기존 `userId`-스코프 테이블은 점진 이관 + 대표 조직 소급 백필 스크립트 제공.
- 증적 API(`/api/upload/evidence`, `/api/uploads/evidence/[...path]`)는 세션+소유자/ADMIN 검사가 견고하나 user-centric — 조직 감사인 공유는 후속(AccessPolicy 레이어) 과제.

## 3. 근거 기반 준수 판정 (Grounded Compliance) — 환각 방지

단일 프롬프트 판정 금지. 모든 GAP 판정 API는 다음 계약을 따른다:

1. **Retrieve**: 사용자 컨텍스트(자산/취약점/인터뷰 응답) → 통제항목 하이브리드 검색(키워드 + 메타필터 `framework`, `domain`, `controlCode`) → 상위 N개(기본 5) 근거 + `control_code`/`excerpt` 반환.
2. **Ground**: 판정 프롬프트에 검색 근거만 주입. 근거가 없으면 `"근거 부족 — 수동 확인 필요"` 를 반환(판정 거부).
3. **Cite**: 응답 JSON에 `citations: [{ controlCode, excerpt, framework }]` 필수 포함. UI에 인용 뱃지 노출.
4. **Audit**: 호출 내역을 `AIUsageLog`(기존 모델)에 `tenant/organizationId`, 인용 코드 배열과 함께 기록.

## 4. 6단계 파이프라인 → 모듈 대응표

| 단계 | 신규 모듈 (제안 경로) | 재사용하는 기존 자산 |
|---|---|---|
| 1 자산/스코프 식별 | `src/lib/grc/assets/` — 인터뷰 챗봇 엔드포인트 + CSV/에이전트 임포트 | `Asset`, `NetworkTopology` |
| 2 GAP 분석 | `src/lib/grc/gap/` — 검색→판정→`GapAnalysis` 저장 | `/api/gap*`, `GapAnalysis`, `ISMSControl` |
| 3 취약점 트리아지 | `src/lib/grc/scan/` — 오탐 필터 + CIA 기반 우선순위(DoR) | `/api/scan*`, `Vulnerability`, `Diagnostic`, `Evaluation` |
| 4 정책 자동 작성 | `src/lib/grc/policy/` — 프로파일 주입 템플릿 + diff | `ISMSSpec`, `OperationManual`, tiptap 에디터 |
| 5 위험 평가 | `src/lib/grc/risk/` — DoR = CIA × Likelihood × Severity, DoA 초과 항목 통제 매핑, 잔여위험 | 신규 테이블 `RiskAssessmentItem` |
| 6 증적 패키징 | `src/lib/grc/evidence/` — OCR/비전 태깅 + 통제번호 ZIP + Excel 목차 + 요약 PDF | `UploadEvidence` API, `src/lib/pdf-export.ts` |

## 5. 단계별 로드맵

- **Phase 0 (본 문서)** — 아키텍처 확정. ✅
- **Phase 1 — Grounded GAP 스파이크**: ✅ 구현 + 프로덕션 DB 스모크 테스트 완료 (2026-11-19). `src/lib/grc/{pii-mask,retrieval,grounded-gap}.ts`, `POST /api/ai/gap/grounded` (PRO 게이트), 환각 인용 폐기·인용 없으면 INSUFFICIENT_GROUNDING 강등, PII 마스킹, AIUsageLog 감사, 순수함수 단위테스트 16건. `npx tsc --noEmit` 클린, 전체 테스트 138건 통과.
  - 사용: `POST /api/ai/gap/grounded` body `{ context: string, focusControlCodes?: string[] }` → `{ status, confidence, summary, gapReasons[], remediationActions[], evidenceRequired[], citations[], retrievedControls[], source }`
  - LLM 우선순위: Gemini(`GOOGLE_GENERATIVE_AI_API_KEY`) → 로컬(`OMODEPS_URL`) → 검색 근거만 반환(수동 판정 유도). 임베딩 도입 시 `retrieveControls()` 내부만 교체하면 됨.
  - **프로덕션 DB 발견사항**: `ISMSControl` 0 rows → 문서화된 런치 절차(README)대로 84개 ISMS-P 통제항목을 **비파괴 upsert로 전환한 시드**(`scripts/seed-compliance-items.ts`)로 적재 확인. 컨테이너 내 실행했으므로 이미지 재빌드 시 호스트 시드와 동일하게 유지됨. `docker compose exec app ls /app/scripts` 로 확인 가능.
  - **스모크 테스트**(컨테이너 내, 읽기 전용): "사용자 계정 임의 생성/삭제 이력 미관리" → 2.5.2/2.5.6/2.5.3 · "백업·복구테스트 부재" → 2.9.2/2.12.2/2.9.6 · "경영진 회의록 미보관" → 1.1.1 검색 성공. 스모크용 임시 파일은 실행 후 삭제함.
  - ⚠️ **남은 재배포 필요**: 실행 중인 컨테이너는 구 빌드이므로 `/api/ai/gap/grounded` 엔드포인트는 재빌드/재시작 후에 활성화됨 (`docker compose up -d --build app`).
- **Phase 2 — 테넌시 가드**: ✅ 1차 구현 완료 (2026-11-19).
  - `src/lib/grc/tenancy.ts` — `resolveWorkspace()`(orgId 명시 시 멤버십 강제 검증/소유자 예외, 미지정 시 첫 조직 기본 → 없으면 PERSONAL), `workspaceWhere()`, `recordInWorkspace()`, `hasAtLeastRole/canWrite/canAudit`. 단위테스트 12건.
  - PERSONAL 워크스페이스 = `organizationId` 없는 개인 모드(본인 데이터만), ORG = 조직 멤버십 검증 모드.
  - `POST /api/ai/gap/grounded` 에 가드 적용: body `organizationId?` 지정 시 권한 없으면 403, 응답에 `workspace` 블록 포함.
  - `scripts/backfill-organizations.ts` — 기본 DRY-RUN, `--apply`로 실행. 조직 없는 사용자에게 PERSONAL 조직 생성 + OWNER 멤버십 + 본인 Asset/ScanUpload 연결. 비파괴·멱등.
  - **프로덕션 적용**: dry-run → apply 실행, 기존 관리자 1명에게 `개인 워크스페이스` 조직 생성(slug `personal-cmwafsuf...`, plan ENTERPRISE) + Asset/ScanUpload 연결 0건.
  - **남은 과제**: (a) 기존 도메인 라우트(assets/scan/gap/reports 등)는 아직 `userId`-스코프 — 점진 이관 필요. (b) 조직 감사인(AUDITOR) 증적 공유 권한 레이어. (c) Vulnerability/Finding 등 scan 하위 테이블은 `scanUploadId` 경유 간접 스코핑 — 직접 `organizationId` 추가는 Phase 5에서 신규 테이블과 함께.
- **Phase 3 — PII 마스킹 전파 + LLM 게이트웨이**: ✅ 구현 완료 (2026-11-19).
  - `src/lib/llm/gateway.ts` — 모든 외부 LLM 호출의 단일 진입점 `llmChat()`: **maskPII 강제** → Gemini(지수 백오프 재시도, `maxRetries`/`retryBaseDelayMs` 조정 가능, `json` 모드로 `responseMimeType=application/json`) → 실패 시 OMODEPS(OpenAI 호환 로컬) 로 graceful degrade → 둘 다 없으면 `source='none'`. 단위테스트 7건 (마스킹 전송 검증 포함).
  - 기존 호출 지점 전수 이관: `src/lib/ai.ts`(스캔 분석, 외부전송 콘텐츠 마스킹), `src/app/api/ai/gap-guide/route.ts`(인라인 Gemini/로컬 로직 → 게이트웨이로 단순화, 정적 fallback 유지), `src/lib/grc/grounded-gap.ts`(자체 Gemini 호출 → 게이트웨이 사용으로 중복 제거). 프론트엔드(`AIGuide.tsx`)는 `source` 값을 무시하므로 호환 유지.
  - 전 외부 전송 컨텍스트에 PII 마스킹 적용 완료. 게이트웨이는 폐쇄망 대응의 스위치 지점 (GOOGLE_GENERATIVE_AI_API_KEY 공백 → 로컬 전용).
  - 참고: `src/lib/ai.ts`의 network-topology 파서에 있던 기존 `no-explicit-any` 3건은 무관하여 그대로 둠.
- **Phase 4 — 정책 자동 생성기**: ✅ 1차 구현 완료 (2026-11-19).
  - `src/lib/grc/policy/templates.ts` — 기업 프로파일 정규화(`normalizeCompanyProfile`), 정책 타입 정의(`isms-policy`/`privacy-policy`/`internal-mgmt-plan`) + 목차, 결정론적 폴백 렌더러(회사명·환경·스택을 전 섹션에 반영, 관련 ISMS-P 통제항목 부록, "초안 — 검토 필요" 고지).
  - `src/lib/grc/policy/generate.ts` — 근거 검색(ISMS-P top-6) → PII 마스킹 프로파일 → 게이트웨이 LLM 생성(코드펜스 자동 제거) → 실패 시 템플릿 폴백. `source: gemini|local-model|fallback`.
  - `POST /api/grc/policy/generate` — PRO 게이트 + 워크스페이스 가드, `save:true` 시 기존 `OperationManual`(+`ManualVersion`)로 저장(v1.0, draft)하여 `/manual` 에디터·승인 워크플로우와 연동. 단위테스트 10건.
  - 미구현(후속): DOCX/Word 출력, 조항 diff·법령 개정 영향 하이라이트, 생성물에 실제 ISMS-P 요구조건 본문 인라인 인용, OperationManual의 `organizationId` 직접 컬럼.
- **Phase 5 — 위험평가 엔진 + 심사 ZIP 패키징**: ✅ 구현 완료 (2026-11-19).
  - **스키마**: 신규 `RiskAssessmentItem`(`risk_assessment_items`) + `Evidence`(`mappedControlCodes String[]`, `docType EVIDENCE|POLICY`), `OperationManual`에 `organizationId` nullable 추가. 모두 additive — 배포 시 `prisma db push`가 자동 적용.
  - **위험평가**: `src/lib/grc/risk/engine.ts` — DoR = CIA합계(3-9) × 발생가능성(1-5) × 심각도(1-5), DoA 기본 36(항목별 override 1-225), `riskLevel` LOW/MEDIUM/HIGH/CRITICAL, `exceedsDoA`, `residualDoR` 잔여위험 재계산. `GET|POST /api/grc/risk`, `PATCH|DELETE /api/grc/risk/[id]` (PRO 게이트 + 워크스페이스 가드 + 재평가 시 DoR 자동 갱신). 단위테스트 11건.
  - **심사 패키징**: `src/lib/grc/evidence/audit-package.ts` — 통제항목별 폴더(`<코드>_<제목>/증적.md`) + `00_목차_index.csv`(UTF-8 BOM, Excel 호환) + `00_요약_summary.md`(준비율/분포) + Evidence 실파일 첨부 + `000_첨부누락.md` + SHA-256 무결성 영수증. `GET /api/grc/evidence/export?year=YYYY` (**ENTERPRISE 전용**): 조직 지정 시 조직 멤버 전체의 GAP 분석 + 조직 증적을 포함.
  - **증적 등록**: `GET|POST /api/grc/evidence` (PRO) — `filePath` 화이트리스트(`/api/uploads/evidence/` + 3세그먼트 + `..` 차단), `mappedControlCodes` 마스터 존재 검증, 미지정 시 제목+텍스트 근거 검색 자동 태깅(환각 방지 원칙 재사용).
  - jszip(+@types/jszip) 신규 의존성. 단위테스트 6건 포함 전체 185건 통과.
  - **2026-11-19 후속**: 패키지에 실제 `00_목차_index.xlsx` 추가 (exceljs — 헤더 스타일/색상코딩/자동필터/요약시트, CSV는 호환용으로 유지).
  - **2026-11-19 후속**: `/api/assets` GET|POST|PATCH에 opt-in 조직 스코핑 (`organizationId` 파라미터 → 멤버십+쓰기권한 강제, 미지정 시 기존 동작 유지). 레거시 라우트 이관의 첫 사례.
  - **운영 발견 → 해결**: Docker env에 키 미주입 확인 → **LM Studio(`http://host.docker.internal:1235`, OpenAI 호환) 연결. `OMODEPS_URL`(루트 또는 /v1 허용 — 코드에서 /v1/chat/completions로 정규화), `OMODEPS_MODEL=google/gemma-4-e4b`**(qwen3.8-27b는 CPU 기준 3~4분으로 실사용 불가, gemma는 ~40초·근거 기반 GAP JSON 품질 우수). 게이트웨이/`localModelChat` 모두 (1) 베이스 URL 정규화 (2) `error`가 200 body에 담겨 오는 케이스를 실패로 처리 (3) 120초 타임아웃. 실측 스모크: source=local-model, piiMasked=true(사내 IP [IPV4_1] 치환됨), GAP/98/citations 정상 반환. 폐쇄망 설계 일치 — 외부 전송 없음. (`GOOGLE_GENERATIVE_AI_API_KEY` 넣으면 Gemini 우선, 실패 시 로컬 degrade). 참고: LM Studio는 200+`{"error": ...}`로 응답하는 특성을 코드에 반영.
  - 미구현(후속): OCR/Vision 기반 자동 태깅(현재는 키워드 리트리버), 실제 Excel(.xlsx) 포맷(현재 CSV/BOM), Evidence ↔ GapAnalysis 증적 연결 UI, 잔여위험 자동 재계산 API, 패키지 생성 시 Telegram 감사 알림.
- **Phase 6 — Hybrid RAG + pgvector**: ✅ 로컬 임베딩 기준 완료 (2026-11-19).
  - DB 이미지 `postgres:16-alpine` → **`pgvector/pgvector:pg16`** (공식, PG16 동일 메이저, PGDATA 볼륨 호환, 무손실 전환 확인 — 84/1/160/6 rows 일치). pgvector 0.8.7 + `control_embeddings` 테이블(scripts/ensure-pgvector.sql) + 84건 임베딩 적재(`scripts/backfill-control-embeddings.ts --apply`, nomic-embed-text-v1.5, 768차원, 로컬 LM Studio, 외부 전송 없음).
  - `src/lib/grc/embedding.ts`(LM Studio /v1/embeddings 클라이언트) + `hybrid-retrieval.ts`(merged = 0.5·kw + 0.5·cosNorm, threshold 0.3, 실패 시 키워드 degrade) + grounded-gap/policy 검색을 하이브리드로 전환.
  - **품질 한계 → 해결**: nomic-embed의 한국어 성능 부족을 확인 → **bge-m3 (text-embedding-bge-m3, 1024 차원, LM Studio 로드됨)로 전면 교체**. control_embeddings를 VECTOR(1024)로 재생성 + 84건 재적재(실패 0). 외주업체 질의에서 2.3.2(외부자 계약 시 보안) 정상 표출. 또한 retrieval.ts에 **한국어 IT 동의어 확장**(디스크→용량/저장공간, 꽉→부족 등 15개)을 추가해 "디스크가 꽉 차는 것을 방지" → 2.9.3 정확 매칭.
  - 스캐너 워커 분리는 미착수.
- **UI 연동 — AI GRC 콘솔 (`/grc`)**: ✅ 구현 완료 (2026-11-19). PRO 게이트(middleware `PRO_ROUTES` + `plan-guard.PAGE_MIN_PLAN` 동기화, 내비게이션 'AI GRC 콘솔' 추가). 4탭: (1) 위험평가 DoR — 목록/요약칩/등록폼/상태변경/삭제 → `/api/grc/risk`, (2) 증적 관리 — 등록(코드 미입력 시 AI 자동 태깅)/목록 → `/api/grc/evidence`, (3) 심사 패키지 — Enterprise 전용, 연도 지정 ZIP 다운로드 + SHA-256/통제항목수/첨부수/누락수 영수증 표시 → `/api/grc/evidence/export`, (4) 정책 생성 — 프로파일 입력→초안 생성→/manual 저장 연결.

### 프로덕션 E2E 검증 (2026-11-19, 임시 계정 생성→검증→삭제)

모든 신규 기능을 실사용 플로우로 검증했다 (임시 ENTERPRISE 계정으로, 완료 후 계정·증적·업로드 파일·임시 스크립트 전부 삭제, DB 1 user 상태로 복구 확인):

- **로그인**: credentials 인증 세션 정상, `/dashboard` 리다이렉트
- **`/grc` UI**: 브라우저로 실제 렌더링 확인 — 사이드바(내비 'AI GRC 콘솔')·브레드크럼·4개 탭·DoR 폼·요약칩·등록 항목 표시 모두 정상
- **위험평가**: 생성(DoR 112, CIA 3/2/2)→목록→PATCH(MITIGATED)→요약칩 갱신→DELETE 모두 200/201
- **증적**: 실제 PNG 업로드→`Evidence` 등록(2.5.1 매핑)→목록→파일 다운로드(소유자 200 / 익명 401) 확인
- **심사 패키지**: `GET /api/grc/evidence/export?year=2026` → HTTP 200, **173개 엔트리(통제항목 84 폴더 + 증적 실파일 2.5.1에 첨부 + CSV/XLSX 목차 + 요약 MD)**, `X-Package-Sha256`이 다운로드 파일의 실측 SHA-256과 정확히 일치, XLSX 목차 파일 포함 확인
- **정책 생성**: `source=local-model`(LM Studio gemma-4-e4b) — 회사 프로파일 반영·근거 통제항목 자동 검색·인용(`[근거: 1.1.5]`)이 포함된 2,869자 정보보호정책서 초안
- **Grounded GAP**: 사내 IP 컨텍스트 → `[IPV4_1]`로 마스킹되어 외부(=LM Studio)로 전달, `status=GAP confidence=95 citations=[2.5.1,2.5.2,2.5.3,2.2.5]`
- **사고 대응 기록**: Phase 6 배포 시 raw SQL 테이블 `control_embeddings`가 Prisma 스키마에 미등록 → entrypoint `db push`가 드롭을 시도하여 앱 기동 실패 → `ControlEmbedding` 모델 등록(`Unsupported("vector(768)")` (이후 bge-m3 전환으로 `vector(1024)`))으로 무손실 복구 (커밋 `e4dadcd`). 교훈: **raw DDL은 금지, 모두 Prisma 모델로 반영할 것**.

### Phase 6b 및 후속 완료 (2026-11-19 오후)

- **격리 스캔 워커**: ✅ `docker/scanner/` (nuclei v3.11.1, nmap, 비파괴 전용: `-no-interactsh`, nmap `-sT --top-ports 50`). Redis 큐(`grc:scan:jobs`) → worker.py → /scan-results/*.json + redis 해시 상태 전이. Compose `scanner` profile (opt-in, 기본 비활성). `POST /api/grc/scan/external` (ENTERPRISE) + `GET ?jobId=` (상태). `/grc` '외부 스캔' 탭에서 등록·자동 폴링(5초). **실전 검증**: 로컬 대상 스캔을 큐에 넣어 worker가 집어 처리(running→done), nmap/nuclei 결과 파일 기록 확인, status=done. rate-limit 50으로 상향(~4-5분/회).
- **증적 비전 자동 태깅 (OCR/Vision)**: ✅ LM Studio gemma-4-e4b(`vision: true`) — 한국어 스캔본에서 정확한 텍스트 추출 실측 확인. `POST /api/grc/evidence/vision` (PNG/JPEG ≤10MB) → 추출 텍스트 + ISMS-P 코드 제안(마스터 존재 검증, 환각 방지) + 비전 모델 검토 의견. [증적 관리] 탭 UI 한 번에 분석 → 추출텍스트/코드/의견 자동 입력 (+ 같은 파일 자동 업로드 → 심사 ZIP에 첨부).
- **조항 Diff**: ✅ `src/lib/diff.ts` (LCS, 1000줄 초과 시 prefix/suffix 폴백) + GRC 콘솔 [정책 생성] 탭 '이전 저장본과 비교' → +/- 라인 색상 + 변경 통계. 단위테스트 6건.
- **Telegram 감사 알림**: 증적 ZIP(SHA-256 영수증) 생성 시 TELEGRAM_* 설정된 경우 자동 발송.
- **레거시 테넌트 이관 (2차)**: ✅ `/api/scan` GET·POST (조직 자산-조직 진단 귀속 강제) · `/api/scan/summary` · `/api/reports/list` (asset.organizationId 조인) · `/api/manual` GET · `/api/gap` GET·POST·PATCH (**GapAnalysis.organizationId 컬럼 추가**) — 모두 opt-in `organizationId` + 멤버십 강제, 개인 워크스페이스 무변경.
- **전체 테스트 208건 통과**, tsc/lint 클린, Docker 재배포 후 healthy 확인.

### 운영 기능 보강 (2026-11-19 저녁)

- **Telegram 실연동**: ✅ 봇 `CERTopenclaw_bot` + 채팅 `gimjonghwan319`(7220628007) 연동 완료 — docker-compose에 `TELEGRAM_BOT_TOKEN/CHAT_ID` 미전달 버그 발견·수정(compose에 env 추가), 실발송 검증(msg_id 9474 수신 확인), `.env`에만 저장(gitignore, 미커밋). 증적 ZIP 생성 시 감사 알림 실발송 확인.
- **DOCX 받기**: ✅ `docx` 패키지 기반 `src/lib/grc/docx.ts`(마크다운 부분집합 변환 — 제목/불릿/번호/굵은글씨, 맑은 고딕) + `POST /api/grc/policy/export` + GRC 콘솔 '정책 생성' 탭에 'DOCX 다운로드' 버튼. 단위테스트 4건(ZIP 매직넘버 검증 포함).
- **운영 모니터링**: ✅ `/api/metrics` (prom-client: Node 기본 + GRC 카운터 5종 — 심사패키지/정책생성/위험평가등록/근거판정/스캔성공). Compose `monitoring` 프로필: Prometheus :9090 + Grafana :3012 (`monitoring/` 프로비저닝, 대시보드 'AI GRC 개요' 자동 구성). 내부망 전용, 집계 전용(테넌트 식별 라벨 없음).
- **법령 개정 감시**: ✅ `src/lib/grc/law-watch.ts` — 법제처 공식 RSS(최신시행/시행예정법령)에서 ISMS-P 관련 키워드(개인정보/정보통신/신용정보/전자금융/위치정보/가명정보/ISMS 등) 감지 → FeatureFlag(`law_watch.state`) 해시 비교 → 변경 시 Telegram + 관리자 Notification. `GET|POST /api/admin/law-watch` (adminRouteGuard, POST=즉시 점검). `scripts/law-watch.ts` + cron 가이드. 순수함수 단위테스트 7건. FeatureFlag에 `value` 컬럼 추가(additive).
- **관리자/unified-view 테넌트**: ✅ `/api/unified-view`에 opt-in `organizationId` 추가 — 조직 모드: 조직 소유 데이터만(갭/매뉴얼/스캔/연결/보고서), 개인 모드 무변경. 관리자 라우트는 플랫폼 운영자 범위(테넌트 격리 불가 — 설계상 의도)임을 문서로 명시.
- **/manual 조항 Diff**: ✅ 검토 상세([id]) 페이지에 '이전 버전과 비교 (Diff)' — ManualVersion 조회 권한 확장(본인 또는 리뷰어/ADMIN/책임자), LCS diff로 +/- 라인 표시.
- **브라우저 E2E(반복 사용 버그 확인)**: ✅ 임시 계정으로 로그인→/grc 5개 탭 전부 렌더링·콘솔 에러 0건 확인.
- **`/api/metrics` 공개**: Prometheus 스크레이프를 위해 middleware public 목록에 추가 (집계 전용, 테넌트 식별 라벨 없음, docker 내부망 전용 — 외부 노출 금지). `docs`와 `LAUNCH_CHECKLIST.md`에 모니터링 프로필 실행 방법 추가.
- **Telegram compose 배선 버그**: docker-compose.yml에 TELEGRAM_BOT_TOKEN/CHAT_ID 자체가 없던 문제 발견·수정 — .env에 있어도 컨테이너에 전달되지 않았음(그래서 "실발송 안 됨"). 이제 env 전달 정상화.
- **전체 테스트 219건 통과**, tsc/lint 클린.

### Phase 1 시연 예시

```bash
curl -X POST http://localhost:3001/api/ai/gap/grounded \
  -H "Content-Type: application/json" -b <세션쿠키> \
  -d '{"context":"사내 10.0.0.5 서버의 사용자 계정을 누구나 생성할 수 있고 삭제 이력이 관리되지 않음"}'
# → citations: [{ controlCode: "2.5.1", ... }], status: "GAP"
```

## 6. 보안 룰 체크리스트 (명세 §Mandatory)

- [x] 모든 신규 테이블/쿼리에 `organizationId`(또는 명시적 `userId` 스코프 + 조직 소속 검증)
- [ ] 컴플라이언스 판정은 검색 근거 인용 필수, 근거 없으면 판정 거부
- [ ] 외부 LLM 호출 전 `maskPII` — IP/계정/내부 도메인 치환 + 로컬 LLM 환경변수 스위치
- [x] Nuclei/Nmap 안전 모드(비파괴) 플래그 하드코딩 검증, 파괴적 템플릿 실행 경로 차단
- [ ] 증적 다운로드는 기존 `/api/uploads/evidence/[...path]` 인가 로직 재사용
- [ ] `AIUsageLog` 에 테넌트·인용코드 기록(감사 추적)

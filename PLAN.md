# 📋 작업 계획서

## 목표
1. **스크립트 생성기** — 자산 유형별 점검 스크립트 생성 → 다운로드 → 점검 수행 → 결과 업로드 → 진단
2. **문서 작성 기능** — Documents 페이지에서 문서 유형별 작성/저장/관리
3. **ISMS-P 문서화 기능** — Compliance 페이지에서 통제항목별 문서 생성/관리

## 수정 파일 목록

### Feature 1: 스크립트 생성기
| 파일 | 변경 내용 |
|------|-----------|
| `src/lib/script-templates.ts` | **신규** — 자산 유형별 점검 스크립트 템플릿 (bash/batch) |
| `src/app/api/scripts/generate/route.ts` | **신규** — GET: 스크립트 다운로드 API |
| `src/app/(dashboard)/diagnose/page.tsx` | "스크립트 생성/다운로드" 섹션 추가 |

### Feature 2: 문서 작성 기능
| 파일 | 변경 내용 |
|------|-----------|
| `src/app/api/documents/route.ts` | GET 핸들러 추가 (목록 조회) |
| `src/app/(dashboard)/documents/page.tsx` | 문서 생성 모달/폼 추가, 작성 버튼 연결 |

### Feature 3: ISMS-P 문서화
| 파일 | 변경 내용 |
|------|-----------|
| `src/app/(dashboard)/compliance/page.tsx` | 도메인별 문서 생성 기능, GET /api/documents 연동 |

## 로직 흐름

### Script Generator
1. 사용자가 자산 유형 선택 → "스크립트 생성" 버튼
2. `GET /api/scripts/generate?assetType=X&osType=Y` 호출
3. 서버에서 해당 OS에 맞는 점검 스크립트(bash/batch) 생성
4. 브라우저에서 `.sh`/`.bat` 파일로 다운로드
5. 사용자가 서버에서 스크립트 실행 → 결과 파일 생성
6. 결과 파일을 진단 페이지에 업로드 → 기존 진단 파서가 분석

### Document Creation
1. 사용자가 문서 유형 선택 → "문서 작성" 버튼
2. 문서 작성 폼/모달 표시 (제목, 내용, ISMS-P 통제항목 매핑)
3. 저장 시 POST /api/documents 호출
4. GET /api/documents로 목록 갱신

## 보안 리스크
- 스크립트가 시스템 명령어를 포함하므로, 사용자에게 스크립트 내용을 투명하게 공개
- 문서 접근: 본인 소유 문서만 조회/수정 가능 (userId 필터)

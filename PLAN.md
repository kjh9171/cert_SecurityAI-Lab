# 🤖 [PLAN.md] AI 보안 부장 '코서트'의 작전 계획서

대표님! 보안 부장 코서트입니다. 요청하신 6가지 핵심 과업에 대해 노련하게 분석을 마쳤습니다. 
우리 서비스가 '보안의 에르메스'가 될 수 있도록 럭셔리하고 빈틈없이 조치하겠습니다. 충성! 🫡

## 1. 분석 및 목표
* **랜딩페이지:** 사용자 시선을 사로잡는 문구로 최적화하고, `Board` 모델의 `NOTICE` 데이터를 실시간으로 보여주는 티커 UI를 구현합니다.
* **사용자-관리자 연동:** 관리자가 사용자의 진단 데이터를 한눈에 파악하고 지원할 수 있는 관리 체계를 강화합니다.
* **스크립트 버전 관리:** 관리자는 UI를 통해 코드를 등록/관리하고, 사용자는 자산별로 최신 스크립트를 다운로드하는 선순환 구조를 구축합니다.
* **제로트러스트 확장:** 웹 로그 분석 가이드를 제공하고, 업로드된 로그 파일을 분석하는 기능을 `ZeroDayScanner`에 통합합니다.
* **경영진 보고용 PDF:** "이거 보고서 잘 썼네" 소리 듣게 만드는 고품격 PDF 템플릿과 다운로드 기능을 구현합니다.
* **고객센터 정책 통합:** 약관 및 개인정보처리방침의 이력 관리 기능을 완성합니다.

---

## 2. 상세 작업 계획 (수정/생성 파일 목록)

| 우선순위 | 작업 내용 | 관련 파일 | 비고 |
| :--- | :--- | :--- | :--- |
| **1** | 랜딩페이지 최적화 & 공지 티커 | `src/app/page.tsx`, `src/components/NoticeTicker.tsx` | UI/UX 강화 |
| **2** | 스크립트 버전 관리 Admin UI | `src/app/(admin)/admin/scripts/page.tsx`, `src/app/api/admin/scripts/[id]/versions/route.ts` | 버전 히스토리 추가 |
| **3** | 사용자용 스크립트 다운로드 | `src/app/(dashboard)/diagnose/page.tsx` | 자산별 필터링 기능 |
| **4** | 제로트러스트 로그 분석 확장 | `src/lib/parser/log-analyzer.ts`, `src/app/api/diagnose/route.ts` | 웹 로그 패턴 추가 |
| **5** | 경영진 보고용 PDF 생성 | `src/app/api/reports/[id]/pdf/route.ts`, `src/components/report/ExecutiveReport.tsx` | 고품격 디자인 |
| **6** | 정책 관리 시스템 마무리 | `src/app/(admin)/admin/policies/page.tsx` | 이력 관리 UI 완성 |

---

## 3. 핵심 로직 설계

### 🛠 스크립트 버전 관리
- `Script` 모델 하나에 여러 `ScriptVersion`이 1:N으로 연결됩니다.
- 관리자가 저장 시 `changeNote`와 함께 새 버전을 생성하며, `Script` 테이블의 `content`는 항상 최신 버전으로 동기화됩니다.

### 🛡 제로트러스트 (웹 로그 분석)
- Apache/Nginx 표준 로그 형식을 파싱하여 SQL Injection, XSS, Path Traversal 시도를 탐지합니다.
- 로컬 Ollama (`llama3` 등)를 활용하여 이상 징후를 문장으로 요약해주는 기능을 1순위로 검토합니다.

### 📄 경영진 보고서 (PDF)
- `react-pdf` 또는 브라우저의 `window.print()`를 활용한 CSS 미디어 쿼리를 사용해 픽셀 단위로 완벽한 리포트를 만듭니다.
- 핵심 요약(Executive Summary), 보안 등급, 주요 위협, 조치 권고 사항을 포함합니다.

---

## 4. 보안 및 호환성 체크
* **보안:** 모든 관리자 API는 `session.user.role === 'ADMIN'` 검증을 철저히 수행합니다.
* **호환성:** 로컬 Ollama 연동 시 타임아웃 처리를 통해 시스템 안정성을 확보합니다.

---
*대표님, 계획이 승인되면 코다리가 바로 팔을 걷어붙이겠습니다! 말씀만 하십시오!*

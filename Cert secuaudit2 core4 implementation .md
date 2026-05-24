# CERT SecuAudit 2.0 — 핵심 4대 기능 완전 구현 보고서

> **문서 목적** : 서버진단·운영명세서(운영현황)·평가작성·갭분석 기능이  
> 실제로 동작하도록 데이터 모델·API·UI·로직을 완전히 명세한 구현 가이드  
> **기준 URL** : https://audit2microsaas.vercel.app/dashboard  
> **작성일** : 2026-05-24  
> **버전** : v1.0  
> **근거** : KISA 주요정보통신기반시설 기술적 취약점 분석·평가 방법 상세가이드  
>           ISMS-P 인증기준 안내서 (2023.11)

---

## 목차

1. [현황 진단 — 동작하지 않는 기능 목록](#1-현황-진단)
2. [기능 아키텍처 전체 흐름도](#2-기능-아키텍처-전체-흐름도)
3. [기능 1 — 서버 진단 (Server Diagnostic)](#3-기능-1--서버-진단-server-diagnostic)
4. [기능 2 — 운영명세서 · 운영현황 관리](#4-기능-2--운영명세서--운영현황-관리)
5. [기능 3 — 평가 작성 (Evaluation Writing)](#5-기능-3--평가-작성-evaluation-writing)
6. [기능 4 — 갭분석 (Gap Analysis)](#6-기능-4--갭분석-gap-analysis)
7. [4대 기능 유기적 연동 흐름](#7-4대-기능-유기적-연동-흐름)
8. [데이터베이스 스키마 전체](#8-데이터베이스-스키마-전체)
9. [API 엔드포인트 전체 명세](#9-api-엔드포인트-전체-명세)
10. [AI 분석 프롬프트 설계](#10-ai-분석-프롬프트-설계)
11. [진단 스크립트 설계](#11-진단-스크립트-설계)
12. [구현 우선순위 및 일정](#12-구현-우선순위-및-일정)

---

## 1. 현황 진단

### 1-1. 기능별 동작 여부

| 기능 대분류 | 세부 기능 | 현재 상태 | 문제 원인 |
|------------|-----------|-----------|-----------|
| **서버 진단** | 자산 등록 | UI만 존재 | 백엔드 API 미연결 |
| | 스크립트 다운로드 | UI만 존재 | 실제 스크립트 파일 없음 |
| | 결과 파일 업로드 | UI만 존재 | 업로드 처리 로직 없음 |
| | AI 분석 실행 | UI만 존재 | OPENROUTER_API 미연결 |
| | 취약점 결과 표시 | ❌ 미구현 | 화면 자체 없음 |
| **운영명세서** | 항목 트리 탐색 | ❌ 미구현 | 화면 자체 없음 |
| | 운영현황 입력 | ❌ 미구현 | DB 테이블 없음 |
| | 증적 파일 첨부 | ❌ 미구현 | 스토리지 미연결 |
| | 버전 히스토리 | ❌ 미구현 | 로직 없음 |
| **평가 작성** | 항목별 평가 입력 | ❌ 미구현 | 화면·DB 없음 |
| | 위험도 산정 | ❌ 미구현 | 로직 없음 |
| | 조치계획 작성 | ❌ 미구현 | 화면 없음 |
| | 이행확인 체크 | ❌ 미구현 | 화면 없음 |
| **갭분석** | 진단결과 → ISMS 매핑 | ❌ 미구현 | 매핑 테이블 없음 |
| | 충족률 계산 | ❌ 미구현 | 계산 로직 없음 |
| | 시각화 차트 | ❌ 미구현 | 화면 없음 |
| | 갭분석 보고서 | ❌ 미구현 | PDF 생성 없음 |

### 1-2. 핵심 누락 인프라

```
❌ 인증(로그인) 자체가 로딩에서 멈춤 → 모든 기능 접근 불가
❌ Supabase Auth 미연결 → 세션 없음
❌ diagnostics / isms_specs / gap_analysis DB 테이블 없음
❌ 실제 진단 스크립트 (Shell/PowerShell) 파일 없음
❌ Claude API 연동 없음 → AI 분석 불가
❌ ISMS-P 80개 항목 시드 데이터 없음 → 갭분석 기준 없음
```

---

## 2. 기능 아키텍처 전체 흐름도

```
┌────────────────────────────────────────────────────────────────────────────┐
│                    CERT SecuAudit 2.0 — 4대 기능 흐름                       │
│                                                                            │
│  이용자                                                                     │
│    │                                                                        │
│    ├── [기능1] 서버 진단 ─────────────────────────────────────────────────► │
│    │    ① 자산 등록 (서버 정보 입력)                                          │
│    │    ② 스크립트 다운로드 (Linux.sh / Windows.ps1)                         │
│    │    ③ 대상 서버에서 실행 → 결과 JSON 생성                                 │
│    │    ④ 결과 파일 업로드 → Supabase Storage                                │
│    │    ⑤ Claude AI 분석 → 취약점 파싱·분류·위험도 산정                       │
│    │    ⑥ 진단 결과 DB 저장 → 대시보드 표시                                   │
│    │         │                                                              │
│    │         │ 분석 완료 시 자동 연동                                          │
│    │         ▼                                                              │
│    ├── [기능3] 평가 작성 ◄────────────────────────────────────────────────  │
│    │    ① 취약점별 상세 평가 입력 (현황, 위험도, 영향도)                        │
│    │    ② 조치 계획 수립 (담당자, 일정, 방법)                                  │
│    │    ③ 이행 결과 확인 (완료/미완료 체크)                                    │
│    │         │                                                              │
│    │         │ ISMS 항목 매핑 자동 연동                                        │
│    │         ▼                                                              │
│    ├── [기능4] 갭분석 ◄───────────────────────────────────────────────────  │
│    │    ① 진단결과 ↔ ISMS-P 80개 항목 자동 매핑                               │
│    │    ② 충족/부분충족/미충족 분류                                            │
│    │    ③ 카테고리별 충족률 계산 및 시각화                                      │
│    │    ④ 미충족 항목 → 운영명세서 작성 유도                                    │
│    │         │                                                              │
│    │         │ 미충족 항목 연동                                                │
│    │         ▼                                                              │
│    └── [기능2] 운영명세서 · 운영현황 ◄──────────────────────────────────── │
│          ① ISMS-P 80항목 구조화 입력 (운영현황 기술)                           │
│          ② 이행 증거 첨부 (파일 업로드)                                        │
│          ③ 관리자 검토 요청 → 승인/반려                                        │
│          ④ 버전 관리 및 이력 추적                                              │
│                                                                            │
│  결과물: 취약점 진단보고서 + 갭분석보고서 + ISMS 운영명세서 → PDF 통합 출력     │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. 기능 1 — 서버 진단 (Server Diagnostic)

### 3-1. 전체 5단계 워크플로우

```
Step 1          Step 2           Step 3          Step 4          Step 5
자산 등록  ──►  스크립트     ──►  결과 업로드  ──►  AI 분석    ──►  결과 확인
(Asset)        다운로드           (Upload)       (OPENROUTER_API)    (Dashboard)
               (Download)
```

---

### 3-2. Step 1 — 자산 등록

#### 화면 구성 (URL: `/dashboard/assets/new`)

```
┌─────────────────────────────────────────────────────────────┐
│  새 자산 등록                                                  │
├─────────────────────────────────────────────────────────────┤
│  [1단계] 서버 유형 선택                                         │
│                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  🐧      │  │  🪟      │  │  🌐      │  │  🗄️     │   │
│  │  Linux   │  │ Windows  │  │ Network  │  │   DB    │   │
│  │  Server  │  │  Server  │  │  Device  │  │  Server │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
├─────────────────────────────────────────────────────────────┤
│  [2단계] 자산 상세 정보                                         │
│                                                             │
│  자산명 *          [  WEB-SERVER-01                        ]  │
│  IP 주소 / 호스트 * [  192.168.1.10                        ]  │
│  OS 정보          [  Ubuntu 22.04 LTS                     ]  │
│  포트 범위         [  22, 80, 443, 3306                    ]  │
│  담당자           [  홍길동                                  ]  │
│  설명             [  웹 서비스 운영 서버                       ]  │
├─────────────────────────────────────────────────────────────┤
│                           [취소]  [자산 등록하기]              │
└─────────────────────────────────────────────────────────────┘
```

#### API 명세

```typescript
// POST /api/assets
interface CreateAssetRequest {
  name: string;           // 자산명 (필수)
  asset_type: 'linux' | 'windows' | 'network' | 'db';
  ip_address: string;     // IP 또는 호스트명
  os_info?: string;       // OS 정보
  ports?: string;         // 점검 대상 포트
  owner_name?: string;    // 담당자
  description?: string;   // 설명
}

interface CreateAssetResponse {
  id: string;             // 생성된 자산 UUID
  name: string;
  asset_type: string;
  created_at: string;
}
```

---

### 3-3. Step 2 — 스크립트 다운로드

#### 스크립트 종류 및 점검 항목 수 (KISA 기반)

| 유형 | 파일명 | 점검 항목 수 | 기반 가이드 |
|------|--------|------------|------------|
| Linux/Unix | `secuaudit_linux_v2.sh` | 72개 항목 | KISA 기술적 취약점 분석·평가 상세가이드 |
| Windows | `secuaudit_windows_v2.ps1` | 77개 항목 | KISA Windows 취약점 점검 가이드 |
| Network | `secuaudit_network_v2.py` | 40개 항목 | KISA 네트워크장비 취약점 가이드 |
| DB (MySQL/MSSQL) | `secuaudit_db_v2.sh` | 35개 항목 | KISA DBMS 취약점 가이드 |

#### Linux 스크립트 점검 항목 구조 (72개)

```bash
# ============================================================
# CERT SecuAudit v2 — Linux/Unix 취약점 진단 스크립트
# 기반: KISA 주요정보통신기반시설 기술적 취약점 분석·평가 상세가이드
# 출력: JSON 형식의 진단 결과 파일
# ============================================================

# [영역 1] 계정 관리 (21개 항목)
U-01  root 계정 원격 접속 제한
U-02  패스워드 복잡성 설정
U-03  계정 잠금 임계값 설정
U-04  패스워드 파일 보호
U-05  root 이외의 UID 0 금지
U-06  root 계정 su 제한
U-07  패스워드 최소 길이
U-08  패스워드 최대 사용 기간
U-09  패스워드 최소 사용 기간
U-10  불필요한 계정 제거
U-11  관리자 그룹 최소화
U-12  계정이 없는 GID 금지
U-13  동일한 UID 금지
U-14  사용자 shell 점검
U-15  세션 타임아웃 설정
U-16  홈디렉터리 소유자 및 권한 설정
U-17  홈디렉터리로 지정한 디렉터리 존재 여부
U-18  숨겨진 파일 및 디렉터리 검색 및 제거
U-19  .netrc 파일 사용 금지
U-20  사용자 홈디렉터리에 .rhost 사용 금지
U-21  월드 쓰기 가능 파일 점검

# [영역 2] 파일 및 디렉터리 관리 (15개 항목)
U-22  /etc/passwd 파일 소유자 및 권한 설정
U-23  /etc/shadow 파일 소유자 및 권한 설정
U-24  /etc/hosts 파일 소유자 및 권한 설정
U-25  /etc/inetd.conf 파일 소유자 및 권한 설정
U-26  /etc/syslog.conf 파일 소유자 및 권한 설정
U-27  /etc/services 파일 소유자 및 권한 설정
U-28  SUID, SGID, Sticky bit 설정 파일 점검
U-29  주요 디렉터리 소유자 및 권한 설정
U-30  /tmp 디렉터리 권한 설정
U-31  /dev 디렉터리 device 파일 점검
U-32  $HOME/.rhosts, hosts.equiv 사용 금지
U-33  접속 IP 및 포트 제한
U-34  hosts.lpd 파일 소유자 및 권한 설정
U-35  NIS 서비스 비활성화
U-36  tftp, talk, ntalk 서비스 비활성화

# [영역 3] 서비스 관리 (25개 항목)
U-37  Finger 서비스 비활성화
U-38  Anonymous FTP 비활성화
U-39  r 계열 서비스 비활성화
U-40  cron 파일 소유자 및 권한 설정
U-41  DoS 공격에 취약한 서비스 비활성화
U-42  NFS 서비스 비활성화
U-43  NFS 접근통제
U-44  automountd 제거
U-45  RPC 서비스 확인
U-46  NIS, NIS+ 점검
U-47  tftp 서비스 비활성화
U-48  SendMail 버전 점검
U-49  스팸 메일 릴레이 제한
U-50  일반 사용자의 Sendmail 실행 방지
U-51  DNS 보안 버전 패치
U-52  DNS Zone Transfer 설정
U-53  Apache 디렉터리 리스팅 제거
U-54  Apache 웹프로세스 권한 제한
U-55  Apache 상위 디렉터리 접근 금지
U-56  Apache 불필요한 파일 제거
U-57  Apache 링크 파일 사용 금지
U-58  Apache 파일 업로드 및 다운로드 제한
U-59  Apache 웹 서비스 영역 분리
U-60  SSH 프로토콜 버전 설정
U-61  FTP 계정 shell 제한

# [영역 4] 패치 관리 (2개 항목)
U-62  최신 보안 패치 및 벤더 권고사항 적용
U-63  커널 버전 점검

# [영역 5] 로그 관리 (9개 항목)
U-64  로그의 정기적 검토 및 보고
U-65  syslog 설정 파일 존재
U-66  syslog 원격 서버 사용
U-67  auth 로그 기록
U-68  su 로그 기록
U-69  cron 로그 기록
U-70  FTP 로그 기록
U-71  sendmail 로그 기록
U-72  접속 IP 및 포트 로그 기록
```

#### 스크립트 출력 JSON 형식

```json
{
  "meta": {
    "tool": "CERT SecuAudit v2.0",
    "os_type": "linux",
    "hostname": "web-server-01",
    "ip_address": "192.168.1.10",
    "os_version": "Ubuntu 22.04.3 LTS",
    "kernel_version": "5.15.0-91-generic",
    "scan_time": "2026-05-24T09:30:00+09:00",
    "total_checks": 72,
    "elapsed_seconds": 45
  },
  "summary": {
    "vulnerable": 8,
    "warning": 12,
    "safe": 52
  },
  "checks": [
    {
      "id": "U-01",
      "category": "계정관리",
      "title": "root 계정 원격 접속 제한",
      "result": "VULNERABLE",
      "severity": "HIGH",
      "current_value": "PermitRootLogin yes",
      "expected_value": "PermitRootLogin no",
      "evidence": "/etc/ssh/sshd_config 파일 내 PermitRootLogin yes 설정 확인",
      "command_used": "grep PermitRootLogin /etc/ssh/sshd_config",
      "isms_p_mapping": ["2.6.2", "2.6.3"]
    },
    {
      "id": "U-02",
      "category": "계정관리",
      "title": "패스워드 복잡성 설정",
      "result": "WARNING",
      "severity": "MEDIUM",
      "current_value": "minlen=6, no complexity rules",
      "expected_value": "minlen=8, complexity enforced",
      "evidence": "/etc/pam.d/common-password 확인",
      "command_used": "cat /etc/pam.d/common-password | grep pam_pwquality",
      "isms_p_mapping": ["2.5.3"]
    }
  ]
}
```

#### 스크립트 다운로드 API

```typescript
// GET /api/scripts/download?type=linux&asset_id={id}&diagnostic_id={id}

// 처리 로직:
// 1. 이용자 인증 확인
// 2. 플랜 확인 (Free도 1회 허용)
// 3. diagnostics 테이블에 신규 레코드 생성 (status='pending')
// 4. Supabase Storage에서 해당 스크립트 파일 서명된 URL 생성 (1시간 유효)
// 5. 다운로드 로그 기록

interface ScriptDownloadResponse {
  download_url: string;         // 서명된 S3/Storage URL
  filename: string;             // secuaudit_linux_v2.sh
  diagnostic_id: string;        // 업로드 시 사용할 진단 ID
  instructions: {
    linux: string[];            // 실행 명령어 단계
    execution_note: string;     // 실행 전 주의사항
  };
  expires_at: string;           // URL 만료 시각
}
```

---

### 3-4. Step 3 — 결과 파일 업로드

#### 업로드 처리 흐름

```typescript
// POST /api/diagnostics/{diagnosticId}/upload
// Content-Type: multipart/form-data

// 서버 처리 순서:
async function handleUpload(diagnosticId: string, file: File) {

  // 1. 파일 검증
  validateFile(file); // JSON/TXT/LOG만 허용, 50MB 이하

  // 2. Supabase Storage에 업로드
  const path = `results/${userId}/${diagnosticId}/${file.name}`;
  await supabase.storage.from('diagnostic-results').upload(path, file);

  // 3. diagnostics 테이블 업데이트
  await supabase.from('diagnostics').update({
    status: 'uploaded',
    result_file_path: path,
    uploaded_at: new Date().toISOString()
  }).eq('id', diagnosticId);

  // 4. AI 분석 큐에 추가 (비동기 트리거)
  await triggerAIAnalysis(diagnosticId);

  return { status: 'uploaded', diagnostic_id: diagnosticId };
}
```

---

### 3-5. Step 4 — AI 분석 (OPENROUTER_API 연동)

#### 분석 파이프라인

```typescript
// POST /api/diagnostics/{diagnosticId}/analyze

async function runAIAnalysis(diagnosticId: string) {

  // 1. 진단 결과 파일 다운로드
  const resultJson = await downloadResultFile(diagnosticId);

  // 2. Claude API 호출 (섹션 10 프롬프트 참조)
  const analysis = await callClaudeAPI({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    system: SYSTEM_PROMPT_VULNERABILITY_ANALYSIS,
    messages: [{
      role: 'user',
      content: buildAnalysisPrompt(resultJson)
    }]
  });

  // 3. 분석 결과 파싱
  const parsedResult = parseAnalysisResult(analysis);

  // 4. DB 저장
  await supabase.from('diagnostics').update({
    status: 'completed',
    ai_analysis: parsedResult,
    vuln_count: parsedResult.summary.total_vulns,
    critical_count: parsedResult.summary.critical,
    isms_mapping: parsedResult.isms_mapping,
    completed_at: new Date().toISOString()
  }).eq('id', diagnosticId);

  // 5. 갭분석 자동 업데이트
  await updateGapAnalysis(userId, parsedResult.isms_mapping);

  // 6. 이용자 알림 발송
  await sendNotification(userId, 'diagnostic_completed', diagnosticId);
}
```

---

### 3-6. Step 5 — 진단 결과 화면

#### URL: `/dashboard/diagnostics/{id}`

```
┌─────────────────────────────────────────────────────────────────────────┐
│  진단 결과 — WEB-SERVER-01                          2026-05-24 09:30    │
│  Ubuntu 22.04 LTS | 192.168.1.10                                       │
├────────────┬────────────┬────────────┬────────────────────────────────┤
│  🔴 위험   │  🟡 주의   │  🟢 양호   │  점검 총계                      │
│   8개      │  12개      │  52개      │  72개 항목                      │
├─────────────────────────────────────────────────────────────────────────┤
│  [필터: 전체▼] [위험] [주의] [양호] [ISMS연관]              [PDF 보고서] │
├──────────┬──────────────────────────────────────────┬──────┬──────────┤
│  U-01    │ root 계정 원격 접속 제한                  │ 🔴위험│ 2.6.2   │
│ [상세▼]  │ /etc/ssh/sshd_config PermitRootLogin yes │      │ 2.6.3   │
│          │ → 조치: PermitRootLogin no 설정 필요     │      │         │
│          │   [평가 작성] [조치계획 수립]              │      │         │
├──────────┼──────────────────────────────────────────┼──────┼──────────┤
│  U-02    │ 패스워드 복잡성 설정 미흡                  │ 🟡주의│ 2.5.3   │
│          │ minlen=6, 복잡도 설정 없음                │      │         │
│          │   [평가 작성] [조치계획 수립]              │      │         │
├──────────┴──────────────────────────────────────────┴──────┴──────────┤
│  📊 ISMS-P 연관 항목 분포                                               │
│  2.5 인증·권한관리 ██████████░░ 60%                                     │
│  2.6 접근통제     ████░░░░░░░░ 30%                                     │
│  2.9 시스템운영   ██░░░░░░░░░░ 20%                                     │
│                                          [갭분석 전체 보기 →]           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 4. 기능 2 — 운영명세서 · 운영현황 관리

### 4-1. ISMS-P 인증기준 항목 구조 (시드 데이터)

ISMS 인증을 받으려는 기관은 '1. 관리체계 수립 및 운영', '2. 보호대책 요구사항' 2개 영역에서 80개의 인증기준을 적용받게 된다.

```
■ 영역 1: 관리체계 수립 및 운영 (16개 항목)
  1.1 관리체계 기반 마련 (4항목)
      1.1.1 정보보호 정책의 수립
      1.1.2 최고책임자의 지정
      1.1.3 정보보호 조직 구성
      1.1.4 범위 설정
  1.2 위험관리 (4항목)
      1.2.1 정보자산 식별
      1.2.2 현황 및 흐름분석
      1.2.3 위험평가
      1.2.4 보호대책 선정
  1.3 관리체계 운영 (3항목)
      1.3.1 보호대책 구현
      1.3.2 보호대책 공유
      1.3.3 운영현황 관리  ← 운영명세서 핵심 항목
  1.4 관리체계 점검 및 개선 (5항목)
      1.4.1 법적 요구사항 준수 검토
      1.4.2 관리체계 점검
      1.4.3 관리체계 개선
      1.4.4 보호대책 효과성 평가
      1.4.5 내부감사

■ 영역 2: 보호대책 요구사항 (64개 항목)
  2.1  정책, 조직, 자산관리 (3항목)
       2.1.1 정책의 유지관리
       2.1.2 조직의 유지관리
       2.1.3 정보자산 관리
  2.2  인적보안 (6항목)
       2.2.1 주요 직무자 지정 및 관리
       2.2.2 직무 분리
       2.2.3 보안 서약
       2.2.4 인식제고 및 교육훈련
       2.2.5 퇴직 및 직무변경 관리
       2.2.6 보안 위반 시 조치
  2.3  외부자 보안 (4항목)
  2.4  물리보안 (7항목)
  2.5  인증 및 권한관리 (6항목)
       2.5.1 사용자 계정 관리
       2.5.2 사용자 인증
       2.5.3 사용자 접근권한 관리
       2.5.4 비밀번호 관리
       2.5.5 특수계정 및 권한 관리
       2.5.6 접근권한 검토
  2.6  접근통제 (7항목)
       2.6.1 네트워크 접근
       2.6.2 정보시스템 접근
       2.6.3 응용프로그램 접근
       2.6.4 데이터베이스 접근
       2.6.5 무선 네트워크 접근
       2.6.6 원격접근 통제
       2.6.7 인터넷 접속 통제
  2.7  암호화 적용 (2항목)
  2.8  정보시스템 도입 및 개발보안 (6항목)
  2.9  시스템 및 서비스 운영관리 (7항목)
  2.10 시스템 및 서비스 보안관리 (9항목)
  2.11 사고 예방 및 대응 (5항목)
  2.12 재해복구 (2항목)
```

---

### 4-2. 운영명세서 입력 화면 설계

#### URL: `/dashboard/isms-specs`

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ISMS 운영명세서 관리                           전체 80항목 진행현황       │
│                                                                         │
│  ✅ 승인: 12  ⏳ 검토중: 5  📝 작성중: 8  ❌ 반려: 2  ⬜ 미작성: 53     │
│  전체 진행률: ████████░░░░░░░░░░░░░░░ 21% (17/80)                       │
├──────────────────────┬──────────────────────────────────────────────────┤
│  [항목 트리]          │  [선택된 항목 상세]                                │
│                      │                                                  │
│ ▼ 1. 관리체계 수립    │  항목: 2.6.2 정보시스템 접근                       │
│   ▶ 1.1 기반마련  ✅  │  카테고리: 보호대책 요구사항 > 접근통제              │
│   ▶ 1.2 위험관리  📝  │  ─────────────────────────────────────────────   │
│   ▶ 1.3 운영      📝  │  【인증기준】                                      │
│   ▶ 1.4 점검개선  ⬜  │  서버, 네트워크시스템 등 정보시스템에 대한 접근은    │
│                      │  업무 목적과 책임에 따라 접근 가능한 시스템,         │
│ ▼ 2. 보호대책         │  최소한의 권한만 부여하여야 한다...                  │
│   ▶ 2.1 정책조직  ✅  │  ─────────────────────────────────────────────   │
│   ▶ 2.2 인적보안  ✅  │  【현재 상태】  ⬜ 미작성                           │
│   ▶ 2.3 외부자    ⬜  │                                                  │
│   ▶ 2.4 물리보안  ⬜  │  갭분석 연결: 진단결과 U-01, U-02 관련              │
│   ▶ 2.5 인증권한  📝  │  취약점 3건이 이 항목과 연관되어 있습니다.          │
│   ▼ 2.6 접근통제  📝  │                                                  │
│     ○ 2.6.1 ✅        │  [📝 운영현황 작성하기]  [갭분석 보기]              │
│     ○ 2.6.2 ⬜  ← 선택│                                                  │
│     ○ 2.6.3 📝        │                                                  │
│     ○ 2.6.4 ⬜        │                                                  │
│     ○ 2.6.5 ⬜        │                                                  │
│     ○ 2.6.6 📝        │                                                  │
│     ○ 2.6.7 ⬜        │                                                  │
└──────────────────────┴──────────────────────────────────────────────────┘
```

---

### 4-3. 운영현황 입력 폼 (핵심 화면)

#### URL: `/dashboard/isms-specs/2.6.2/edit`

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ← 운영명세서 목록                                                        │
│  2.6.2 정보시스템 접근                            [임시저장] [검토요청]    │
│  상태: 📝 작성중 | 버전: v1                                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ▣ 인증기준 (참고용)                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ 서버, 네트워크시스템 등 정보시스템에 대한 접근은 업무 목적과 책임에  │   │
│  │ 따라 접근 가능한 시스템, 데이터, 서비스, 접근시간, 접근방법 등을    │   │
│  │ 사전에 정의하여 최소한의 권한만 부여하여야 한다. 정보시스템 접근    │   │
│  │ 현황을 주기적으로 검토하여 접근권한을 적절히 관리하여야 한다.      │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 이행 현황 *                                                            │
│     ○ 완전 이행    ● 부분 이행    ○ 미이행    ○ 해당 없음               │
│                                                                         │
│  ▣ 운영현황 기술 *                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ [AI 초안 생성] 버튼 → 갭분석 결과 기반 초안 자동 작성               │   │
│  │                                                                 │   │
│  │ 접근 통제 현황:                                                  │   │
│  │ - 방화벽(F/W)을 통한 IP 기반 접근 통제 운영 중                   │   │
│  │ - 서버 접속은 VPN + OTP 이중 인증 적용                           │   │
│  │ - 서버별 접근 가능 계정 목록 관리 (2026년 3월 기준)               │   │
│  │                                                                 │   │
│  │ 미흡 사항:                                                       │   │
│  │ - root 계정 SSH 직접 접근 차단 미적용 (U-01 취약점 연관)         │   │
│  │ - 접근 권한 정기 검토 주기 미수립                                │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 이행 증거 및 방법                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ - 방화벽 정책 문서 (SEC-NET-001)                                 │   │
│  │ - VPN 접속 로그 (월별 보관)                                      │   │
│  │ - 계정 관리 대장 (INFO-ACC-2026)                                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 담당 부서 / 담당자                                                      │
│  부서: [  정보보안팀               ]  담당자: [  김보안              ]    │
│                                                                         │
│  ▣ 관련 내부 문서 번호                                                     │
│  [SEC-NET-001 ×] [INFO-ACC-2026 ×] [+ 추가]                            │
│                                                                         │
│  ▣ 이행 주기 / 검토 일정                                                   │
│  최근 검토일: [ 2026-03-01 ]   다음 검토일: [ 2027-03-01 ]              │
│                                                                         │
│  ▣ 개선 계획 (부분이행·미이행 시)                                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ 1. root SSH 차단: 2026-06-30까지 sshd_config 설정 완료           │   │
│  │ 2. 접근권한 정기 검토: 분기별 1회 체계 수립 (2026-07-01)          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│  완료 예정일: [ 2026-07-31  ]                                            │
│                                                                         │
│  ▣ 증적 파일 첨부                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │   📂 파일을 드래그하거나 클릭하여 업로드                           │   │
│  │   지원: PDF, DOCX, XLSX, PNG, JPG (최대 10MB/파일)              │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│  첨부됨: 📄 방화벽정책서_v3.pdf [미리보기] [삭제]                         │
│          📊 계정관리대장_2026Q1.xlsx [미리보기] [삭제]                    │
│                                                                         │
│  ▣ 연관 취약점 (갭분석 자동 연결)                                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  🔴 U-01 root 계정 원격 접속 제한 — 미조치                        │   │
│  │  🟡 U-02 패스워드 복잡성 설정 — 부분조치                          │   │
│  │  🟡 U-60 SSH 프로토콜 버전 설정 — 확인필요                        │   │
│  │  [취약점 상세 보기 →]                                             │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 관리자 검토 의견 (제출 후 관리자 작성)                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  아직 검토 의견이 없습니다. 검토 요청 후 확인하세요.               │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│               [← 이전 항목]  [임시저장]  [검토 요청 제출]  [다음 항목 →]   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 4-4. 운영명세서 AI 초안 생성 기능

```typescript
// POST /api/isms-specs/{controlId}/generate-draft
// 갭분석 결과를 바탕으로 운영현황 초안을 AI가 자동 생성

async function generateSpecDraft(controlId: string, userId: string) {

  // 1. 해당 ISMS 항목 연관 취약점 조회
  const linkedVulns = await getLinkedVulnerabilities(userId, controlId);

  // 2. 기존 진단 결과 조회
  const latestDiagnostic = await getLatestDiagnostic(userId);

  // 3. Claude API로 초안 생성
  const draft = await callClaudeAPI({
    system: `당신은 ISMS-P 인증 전문가입니다. 
             주어진 취약점 진단 결과를 바탕으로 
             해당 ISMS-P 인증기준 항목의 운영현황 기술서 초안을 
             작성하세요. 현재 이행 현황, 미흡 사항, 개선 계획을 
             구체적으로 작성하세요.`,
    messages: [{
      role: 'user',
      content: `
        ISMS-P 항목: ${controlId} - ${getControlName(controlId)}
        인증기준: ${getControlDescription(controlId)}
        
        연관 취약점 진단 결과:
        ${JSON.stringify(linkedVulns, null, 2)}
        
        위 정보를 바탕으로 운영현황 초안을 작성해주세요.
      `
    }]
  });

  return draft;
}
```

---

## 5. 기능 3 — 평가 작성 (Evaluation Writing)

### 5-1. 평가 작성 개념

**평가 작성**은 진단 스크립트가 발견한 각 취약점에 대해 이용자가 직접:
- 현재 상황을 서술하고
- 위험도와 영향도를 판단하여
- 조치 계획과 담당자를 지정하고
- 이행 완료 여부를 추적하는

**보안 취약점 관리 워크플로우**입니다.

---

### 5-2. 평가 작성 화면

#### URL: `/dashboard/diagnostics/{diagId}/evaluate/{checkId}`

```
┌─────────────────────────────────────────────────────────────────────────┐
│  취약점 평가 작성                                                          │
│  U-01 root 계정 원격 접속 제한          🔴 위험 (HIGH)  |  ISMS: 2.6.2   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ▣ 취약점 개요 (자동 입력)                                                  │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ 발견 내용: /etc/ssh/sshd_config 파일에 PermitRootLogin yes 설정  │   │
│  │ 위험성: root 계정으로 SSH 직접 접속이 가능하여 무차별 대입 공격     │   │
│  │         (Brute Force Attack)에 취약합니다.                       │   │
│  │ KISA 기준: U-01 root 계정 원격 접속 제한 — 취약                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 위험도 평가 *                                                           │
│  기본 위험도: 🔴 HIGH (스크립트 자동 분류)                                  │
│  최종 위험도: ○ 심각(Critical)  ● 높음(High)  ○ 중간(Medium)  ○ 낮음    │
│                                                                         │
│  ▣ 영향도 평가 *                                                           │
│  비밀성:  ○ 높음  ● 중간  ○ 낮음      (외부 노출 시 비밀정보 영향)       │
│  무결성:  ● 높음  ○ 중간  ○ 낮음      (데이터 변조 가능성)              │
│  가용성:  ○ 높음  ○ 중간  ● 낮음      (서비스 중단 가능성)              │
│                                                                         │
│  ▣ 현황 평가 기술 *                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ [AI 초안] root 계정의 SSH 직접 접속이 허용되어 있어, 외부에서     │   │
│  │ 무차별 대입 공격을 통한 root 권한 탈취 가능성이 존재함.           │   │
│  │ 현재 별도의 SSH 접근 IP 제한 없이 0.0.0.0/0으로 개방되어 있음.   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 이행 현황                                                               │
│     ○ 이행 완료    ○ 이행 중    ● 미이행    ○ 위험 수용                   │
│                                                                         │
│  ▣ 조치 방안 *                                                             │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ [AI 조치방안]                                                    │   │
│  │ 1. /etc/ssh/sshd_config에서 PermitRootLogin no 설정             │   │
│  │ 2. sudo 설정으로 필요한 경우 일반 계정을 통한 권한 상승 허용      │   │
│  │ 3. AllowUsers 설정으로 SSH 접속 가능 계정 명시                   │   │
│  │ 4. sshd 서비스 재시작 후 접속 테스트 필수                        │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ 조치 계획                                                               │
│  담당자:      [  홍길동 (정보보안팀)                              ]       │
│  조치 방법:   ○ 설정 변경  ○ 패치 적용  ○ 정책 수립  ○ 교육 실시        │
│              ● 기타: [  sshd_config 수정 후 재시작                ]       │
│  조치 기한:   [ 2026-06-15  ]                                            │
│  조치 후 검증 방법: [  SSH root 로그인 시도 후 차단 확인              ]    │
│                                                                         │
│  ▣ 이행 확인 (조치 완료 후 체크)                                            │
│  □ 조치 완료                                                              │
│  □ 조치 결과 검증 완료                                                     │
│  □ 증적 확보 완료                                                          │
│  완료 일시: [           ]                                                │
│                                                                         │
│  ▣ 참고 자료 (KISA 조치 가이드)                                             │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ KISA 조치 가이드:                                                │   │
│  │ vi /etc/ssh/sshd_config                                         │   │
│  │ PermitRootLogin no  # yes → no 로 변경                          │   │
│  │ systemctl restart sshd  # 서비스 재시작                          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ▣ ISMS-P 연관 항목                                                        │
│  📋 2.6.2 정보시스템 접근  → [운영명세서 바로가기]                          │
│  📋 2.6.3 응용프로그램 접근                                                │
│                                                                         │
│        [← 이전 취약점]      [저장]      [다음 취약점 →]                   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 5-3. 평가 데이터 모델

```typescript
// evaluations 테이블 레코드 구조
interface VulnerabilityEvaluation {
  id: string;
  diagnostic_id: string;       // 진단 ID
  check_id: string;            // U-01, U-02 등
  user_id: string;

  // 위험도 평가
  original_severity: 'HIGH' | 'MEDIUM' | 'LOW';   // AI 자동 분류
  adjusted_severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';  // 이용자 조정

  // 영향도
  confidentiality: 'HIGH' | 'MEDIUM' | 'LOW';
  integrity: 'HIGH' | 'MEDIUM' | 'LOW';
  availability: 'HIGH' | 'MEDIUM' | 'LOW';

  // 현황 및 조치
  situation_desc: string;       // 현황 평가 기술
  compliance_status: 'compliant' | 'partial' | 'non_compliant' | 'accepted';
  remediation_plan: string;     // 조치 방안
  owner_name: string;           // 담당자
  remediation_method: string;   // 조치 방법
  due_date: string;             // 조치 기한
  verification_method: string;  // 검증 방법

  // 이행 확인
  is_completed: boolean;
  completion_date?: string;
  is_verified: boolean;
  evidence_confirmed: boolean;

  // ISMS 매핑
  isms_controls: string[];      // 관련 ISMS-P 항목 ID

  created_at: string;
  updated_at: string;
}
```

---

### 5-4. 평가 목록 대시보드

#### URL: `/dashboard/diagnostics/{diagId}/evaluations`

```
┌─────────────────────────────────────────────────────────────────────────┐
│  평가 관리 — WEB-SERVER-01 (2026-05-24 진단)                             │
│                                                                         │
│  전체 72건 | 평가완료 45건 | 미평가 27건                                   │
│  진행률: ████████████████████░░░░░░░░ 63%                                │
├───────────────────────────────────────────────────────────────────┬─────┤
│  [전체▼] [위험▼] [이행상태▼] [ISMS항목▼]       검색: [         ] │내보내기│
├────────┬──────────────────────────────┬──────┬────────┬─────────┬─────┤
│ 항목ID │ 취약점명                      │위험도│ 이행현황│  기한   │ 상태│
├────────┼──────────────────────────────┼──────┼────────┼─────────┼─────┤
│ U-01   │ root 계정 원격 접속 제한       │🔴HIGH│ 미이행  │06-15    │📝작성│
│ U-02   │ 패스워드 복잡성 설정           │🟡MED │ 이행중  │06-30    │✅완료│
│ U-07   │ 패스워드 최소 길이             │🟡MED │ 미이행  │미설정   │⬜미작│
│ U-28   │ SUID, SGID 파일 점검         │🔴HIGH│ 미이행  │미설정   │⬜미작│
│ U-60   │ SSH 프로토콜 버전 설정        │🟡MED │ 이행완료│-        │✅완료│
│ ...                                                                     │
├─────────────────────────────────────────────────────────────────────────┤
│  조치 현황 요약                                                            │
│  🔴 위험(8건): 조치완료 1 / 이행중 2 / 미이행 5                           │
│  🟡 주의(12건): 조치완료 6 / 이행중 3 / 미이행 3                          │
│  [전체 평가 보고서 생성] [엑셀 내보내기]                                    │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 6. 기능 4 — 갭분석 (Gap Analysis)

### 6-1. 갭분석 개념 및 자동 연동

```
진단 결과 (취약점 N건)
     │
     ▼
취약점 ↔ ISMS-P 항목 매핑 테이블 조회
     │
     ▼
ISMS-P 80개 항목별 충족 여부 판정
     │
     ├── 충족 (Safe)         : 연관 취약점 모두 양호
     ├── 부분충족 (Partial)  : 연관 취약점 일부 발견
     └── 미충족 (Gap)       : 연관 취약점 위험/주의 수준
```

### 6-2. 취약점 ↔ ISMS-P 항목 매핑 테이블 (핵심 데이터)

```json
{
  "vuln_isms_mapping": {
    "U-01": { "isms_controls": ["2.6.2", "2.6.3"], "impact": "HIGH" },
    "U-02": { "isms_controls": ["2.5.3", "2.5.4"], "impact": "MEDIUM" },
    "U-03": { "isms_controls": ["2.5.3"], "impact": "MEDIUM" },
    "U-04": { "isms_controls": ["2.6.2"], "impact": "HIGH" },
    "U-05": { "isms_controls": ["2.5.5", "2.6.2"], "impact": "HIGH" },
    "U-06": { "isms_controls": ["2.5.5"], "impact": "MEDIUM" },
    "U-07": { "isms_controls": ["2.5.4"], "impact": "MEDIUM" },
    "U-08": { "isms_controls": ["2.5.4"], "impact": "LOW" },
    "U-09": { "isms_controls": ["2.5.4"], "impact": "LOW" },
    "U-10": { "isms_controls": ["2.5.1"], "impact": "MEDIUM" },
    "U-11": { "isms_controls": ["2.5.5", "2.2.2"], "impact": "HIGH" },
    "U-13": { "isms_controls": ["2.5.1"], "impact": "MEDIUM" },
    "U-22": { "isms_controls": ["2.9.3", "2.9.4"], "impact": "HIGH" },
    "U-23": { "isms_controls": ["2.5.4", "2.9.3"], "impact": "HIGH" },
    "U-28": { "isms_controls": ["2.9.3", "2.6.2"], "impact": "HIGH" },
    "U-40": { "isms_controls": ["2.9.5", "2.6.2"], "impact": "MEDIUM" },
    "U-60": { "isms_controls": ["2.6.6"], "impact": "HIGH" },
    "U-62": { "isms_controls": ["2.10.1"], "impact": "HIGH" },
    "U-64": { "isms_controls": ["2.9.5", "2.11.4"], "impact": "MEDIUM" }
  }
}
```

---

### 6-3. 갭분석 계산 로직

```typescript
// POST /api/gap-analysis/calculate
// 진단 완료 후 자동 실행 또는 이용자 수동 트리거

async function calculateGapAnalysis(userId: string, diagnosticId: string) {

  // 1. 최신 진단 결과 조회
  const diagnostic = await getDiagnostic(diagnosticId);
  const checks = diagnostic.result_raw.checks;

  // 2. ISMS-P 80개 항목 초기화
  const imsControls = await getAllIsmsControls(); // 80개 항목 목록
  const gapResult: GapResult = {};

  imsControls.forEach(control => {
    gapResult[control.id] = {
      control_id: control.id,
      control_name: control.name,
      category: control.category,
      status: 'not_assessed',  // 초기값
      related_vulns: [],
      compliance_score: 100    // 초기값 (100점 → 취약점 발견 시 감점)
    };
  });

  // 3. 취약점별 ISMS 항목 충족률 계산
  checks.forEach(check => {
    const mapping = VULN_ISMS_MAPPING[check.id];
    if (!mapping) return;

    mapping.isms_controls.forEach(controlId => {
      if (!gapResult[controlId]) return;

      // 취약점 목록에 추가
      gapResult[controlId].related_vulns.push({
        check_id: check.id,
        title: check.title,
        result: check.result,
        severity: check.severity
      });

      // 점수 감점 (심각도별 차등)
      const deduction = {
        'VULNERABLE': { HIGH: 40, MEDIUM: 25, LOW: 10 },
        'WARNING':    { HIGH: 20, MEDIUM: 10, LOW: 5  },
        'SAFE':       { HIGH: 0,  MEDIUM: 0,  LOW: 0  }
      };

      const score = deduction[check.result]?.[check.severity] ?? 0;
      gapResult[controlId].compliance_score = Math.max(
        0,
        gapResult[controlId].compliance_score - score
      );
    });
  });

  // 4. 충족 상태 결정
  Object.keys(gapResult).forEach(controlId => {
    const score = gapResult[controlId].compliance_score;
    const vulns = gapResult[controlId].related_vulns;

    if (vulns.length === 0) {
      gapResult[controlId].status = 'not_applicable'; // 관련 취약점 없음
    } else if (score >= 80) {
      gapResult[controlId].status = 'compliant';      // 충족
    } else if (score >= 40) {
      gapResult[controlId].status = 'partial';        // 부분충족
    } else {
      gapResult[controlId].status = 'non_compliant';  // 미충족 (갭)
    }
  });

  // 5. DB 저장
  await saveGapAnalysis(userId, diagnosticId, gapResult);

  // 6. 운영명세서 연동 — 미충족 항목 하이라이트
  await updateIsmsSpecsWithGapResult(userId, gapResult);

  return gapResult;
}
```

---

### 6-4. 갭분석 화면

#### URL: `/dashboard/gap-analysis`

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ISMS-P 갭분석                              마지막 갱신: 2026-05-24 09:45 │
│  기준 진단: WEB-SERVER-01 (2026-05-24)    [다른 진단 선택▼]  [보고서 생성]│
├────────────┬────────────┬────────────┬──────────────────────────────────┤
│  ✅ 충족    │  ⚠️ 부분충족│  ❌ 미충족  │  📊 전체 충족률                  │
│   31항목   │  24항목    │  25항목    │  ████████████░░░░░░░  61%        │
│   38.8%    │  30.0%     │  31.2%     │  (80개 항목 기준)                 │
├─────────────────────────────────────────────────────────────────────────┤
│  [전체] [충족] [부분충족] [미충족] 카테고리: [전체▼]                        │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  카테고리별 충족률 (레이더 차트 or 막대 차트)                               │
│                                                                         │
│  2.5 인증·권한관리  ██████████████████░░░░░░ 72%  (6항목 중 충족 4)      │
│  2.6 접근통제      ████████████░░░░░░░░░░░░ 50%  (7항목 중 충족 3)      │
│  2.9 시스템운영    ████████████░░░░░░░░░░░░ 48%  (7항목 중 충족 3)      │
│  2.10 보안관리     ██████████░░░░░░░░░░░░░░ 40%  (9항목 중 충족 3)      │
│  2.11 사고대응     ████████████████░░░░░░░░ 67%  (5항목 중 충족 3)      │
│  1.3 운영관리      ████████░░░░░░░░░░░░░░░░ 33%  (3항목 중 충족 1)      │
│  ...                                                                    │
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│  갭(미충족) 항목 상세 — 우선순위 순                                         │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ ❌ 2.6.2 정보시스템 접근                     충족률: 20%  [HIGH]  │  │
│  │    관련 취약점: U-01(위험), U-04(위험), U-60(주의)               │  │
│  │    운영명세서: 미작성                                             │  │
│  │    [운영명세서 작성] [평가 보기]                                   │  │
│  ├──────────────────────────────────────────────────────────────────┤  │
│  │ ❌ 2.5.4 비밀번호 관리                        충족률: 35%  [HIGH]  │  │
│  │    관련 취약점: U-02(주의), U-07(주의), U-08(주의)               │  │
│  │    운영명세서: 작성중                                             │  │
│  │    [운영명세서 이어쓰기] [평가 보기]                              │  │
│  ├──────────────────────────────────────────────────────────────────┤  │
│  │ ⚠️ 2.9.3 시스템 파일 관리                    충족률: 55%  [MED]   │  │
│  │    관련 취약점: U-22(주의), U-23(주의), U-28(위험)               │  │
│  │    운영명세서: 미작성                                             │  │
│  │    [운영명세서 작성] [평가 보기]                                   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  [갭분석 보고서 PDF 다운로드] [ISMS 심사 대비 체크리스트]                   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### 6-5. 갭분석 → 운영명세서 자동 연동

```typescript
// 갭분석 결과를 운영명세서에 자동 반영하는 로직

async function updateIsmsSpecsWithGapResult(
  userId: string,
  gapResult: GapResult
) {
  for (const [controlId, result] of Object.entries(gapResult)) {

    // 기존 운영명세서 확인
    const existingSpec = await getIsmsSpec(userId, controlId);

    if (!existingSpec) {
      // 미충족 항목은 운영명세서 미작성 알림 생성
      if (result.status === 'non_compliant') {
        await createNotification(userId, {
          type: 'gap_detected',
          title: `ISMS 갭 발견: ${controlId}`,
          message: `취약점 ${result.related_vulns.length}건과 연관된 항목입니다.`,
          link: `/dashboard/isms-specs/${controlId}/edit`
        });
      }
    } else {
      // 기존 운영명세서에 갭분석 결과 연동 업데이트
      await updateIsmsSpec(existingSpec.id, {
        gap_status: result.status,
        gap_score: result.compliance_score,
        related_vulns: result.related_vulns,
        last_gap_sync: new Date().toISOString()
      });
    }
  }
}
```

---

### 6-6. 갭분석 보고서 PDF 구조

```
CERT SecuAudit ISMS-P 갭분석 보고서
─────────────────────────────────────────
기업명: ABC 주식회사
대상 서버: WEB-SERVER-01 외 n개
진단 일자: 2026-05-24
보고서 생성: 2026-05-24

[1] 종합 충족률 현황
    전체: 61% (80항목 중 49항목 충족)
    ■ 충족: 31항목 | ■ 부분충족: 18항목 | □ 미충족: 31항목

[2] 카테고리별 충족 현황
    레이더 차트 + 카테고리별 상세 표

[3] 미충족(갭) 항목 상세
    항목코드 | 항목명 | 충족률 | 연관 취약점 | 우선순위

[4] 조치 권고사항 (우선순위별)
    1순위: 즉시 조치 필요 (0~40%)
    2순위: 단기 조치 필요 (40~60%)
    3순위: 중기 개선 필요 (60~80%)

[5] 운영명세서 작성 현황
    작성 완료 / 검토 중 / 미작성 항목 목록

[6] ISMS 인증 준비도 평가
    현재 수준 → 인증 취득 목표 경로 제시
```

---

## 7. 4대 기능 유기적 연동 흐름

### 7-1. 이벤트 기반 자동 연동

```
이벤트                           자동 처리
────────                         ────────────────────────────────────────
진단 결과 업로드 완료    ──────►  AI 분석 자동 시작
                                  ↓
AI 분석 완료            ──────►  갭분석 자동 갱신
                                  갭분석 점수 → ISMS 항목별 상태 업데이트
                                  미충족 항목 알림 발송
                                  ↓
갭분석 갱신 완료        ──────►  운영명세서 연관 취약점 목록 자동 업데이트
                                  미작성 운영명세서 → 알림 + CTA 버튼 표시
                                  ↓
운영명세서 작성 후       ──────►  해당 ISMS 항목 운영현황 상태 업데이트
검토 요청 제출                    관리자 알림 발송
                                  ↓
평가 작성 완료          ──────►  조치계획 추적 캘린더 업데이트
                                  기한 도래 시 알림 발송
                                  이행 완료 시 갭분석 점수 자동 재계산
```

### 7-2. 상태 전이 통합 뷰

```
취약점 발견 (진단)
     │
     ▼
[평가 미작성] ──► 평가 작성 ──► [조치 중] ──► [조치 완료] ──► [검증 완료]
     │                               │               │
     │ ISMS 매핑                      │               │ 갭분석
     ▼                               ▼               ▼  자동갱신
[ISMS 갭 발생] ──► 운영명세서 ──► [작성중] ──► [검토요청] ──► [승인]
                     작성
```

---

## 8. 데이터베이스 스키마 전체

### 8-1. 서버 진단 관련 테이블

```sql
-- 자산 테이블
CREATE TABLE assets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,                      -- 자산명
  asset_type   TEXT NOT NULL                       -- linux / windows / network / db
                 CHECK (asset_type IN ('linux','windows','network','db')),
  ip_address   TEXT,                               -- IP 또는 호스트명
  os_info      TEXT,                               -- OS 정보
  ports        TEXT,                               -- 점검 대상 포트
  owner_name   TEXT,                               -- 담당자
  description  TEXT,                               -- 설명
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 진단 실행 테이블
CREATE TABLE diagnostics (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES users(id) ON DELETE CASCADE,
  asset_id          UUID REFERENCES assets(id),
  status            TEXT DEFAULT 'pending'          -- pending / uploaded / analyzing / completed / failed
                      CHECK (status IN ('pending','uploaded','analyzing','completed','failed')),
  script_type       TEXT,                           -- linux / windows / network / db
  script_version    TEXT,                           -- v2.0.1
  result_file_path  TEXT,                           -- Supabase Storage 경로
  result_raw        JSONB,                          -- 스크립트 출력 원본 JSON
  ai_analysis       JSONB,                          -- AI 분석 결과
  vuln_count        INT DEFAULT 0,                  -- 총 취약점 수
  critical_count    INT DEFAULT 0,                  -- 위험 등급 수
  warning_count     INT DEFAULT 0,                  -- 주의 등급 수
  safe_count        INT DEFAULT 0,                  -- 양호 수
  isms_mapping      JSONB,                          -- 취약점별 ISMS-P 매핑 결과
  uploaded_at       TIMESTAMPTZ,
  analysis_started_at TIMESTAMPTZ,
  completed_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- 취약점 평가 테이블
CREATE TABLE evaluations (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  diagnostic_id          UUID REFERENCES diagnostics(id) ON DELETE CASCADE,
  user_id                UUID REFERENCES users(id) ON DELETE CASCADE,
  check_id               TEXT NOT NULL,             -- U-01, U-02 등
  original_severity      TEXT,                      -- AI 자동 분류
  adjusted_severity      TEXT,                      -- 이용자 조정 위험도
  confidentiality        TEXT,                      -- 비밀성 영향도
  integrity              TEXT,                      -- 무결성 영향도
  availability           TEXT,                      -- 가용성 영향도
  situation_desc         TEXT,                      -- 현황 평가 기술
  compliance_status      TEXT DEFAULT 'non_compliant'
                           CHECK (compliance_status IN
                             ('compliant','partial','non_compliant','accepted')),
  remediation_plan       TEXT,                      -- 조치 방안
  owner_name             TEXT,                      -- 담당자
  remediation_method     TEXT,                      -- 조치 방법
  due_date               DATE,                      -- 조치 기한
  verification_method    TEXT,                      -- 검증 방법
  is_completed           BOOLEAN DEFAULT FALSE,     -- 이행 완료 여부
  completion_date        DATE,                      -- 완료 일자
  is_verified            BOOLEAN DEFAULT FALSE,     -- 검증 완료 여부
  evidence_confirmed     BOOLEAN DEFAULT FALSE,     -- 증적 확보 여부
  isms_controls          TEXT[],                    -- 연관 ISMS-P 항목 코드 배열
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(diagnostic_id, check_id)
);
```

### 8-2. ISMS 운영명세서 관련 테이블

```sql
-- ISMS-P 인증기준 항목 마스터 (시드 데이터 80개)
CREATE TABLE isms_controls (
  id           TEXT PRIMARY KEY,                    -- 1.1.1, 2.6.2 등
  category_l1  TEXT NOT NULL,                       -- 관리체계 수립 및 운영 / 보호대책 요구사항
  category_l2  TEXT NOT NULL,                       -- 관리체계 기반 마련 / 접근통제 등
  name         TEXT NOT NULL,                       -- 항목명
  description  TEXT NOT NULL,                       -- 인증기준 내용
  isms_only    BOOLEAN DEFAULT TRUE,                -- ISMS만 해당 여부
  sort_order   INT                                  -- 정렬 순서
);

-- 운영명세서 테이블
CREATE TABLE isms_specs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  control_id      TEXT REFERENCES isms_controls(id), -- 항목 ID (2.6.2 등)
  status          TEXT DEFAULT 'draft'
                    CHECK (status IN ('draft','submitted','reviewing','approved','rejected')),
  compliance_status TEXT DEFAULT 'non_compliant'
                      CHECK (compliance_status IN
                        ('compliant','partial','non_compliant','not_applicable')),
  -- 운영현황 본문 필드
  situation_desc  TEXT,                             -- 운영현황 기술
  evidence_desc   TEXT,                             -- 이행 증거 및 방법
  owner_dept      TEXT,                             -- 담당 부서
  owner_name      TEXT,                             -- 담당자
  related_docs    TEXT[],                           -- 관련 내부 문서 번호 배열
  review_cycle    TEXT,                             -- 검토 주기
  last_review_date DATE,                            -- 최근 검토일
  next_review_date DATE,                            -- 다음 검토일
  improvement_plan TEXT,                            -- 개선 계획
  improvement_due_date DATE,                        -- 개선 완료 예정일
  evidence_files  TEXT[],                           -- 첨부 파일 경로 배열
  -- 갭분석 연동 필드
  gap_status      TEXT,                             -- compliant / partial / non_compliant
  gap_score       INT,                              -- 충족률 점수 (0~100)
  related_vulns   JSONB,                            -- 연관 취약점 목록
  last_gap_sync   TIMESTAMPTZ,                      -- 마지막 갭분석 동기화 시각
  -- 관리자 검토
  admin_comment   TEXT,                             -- 관리자 검토 의견
  reviewer_id     UUID REFERENCES users(id),
  reviewed_at     TIMESTAMPTZ,
  -- 버전 관리
  version         INT DEFAULT 1,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, control_id, version)
);

-- 운영명세서 버전 히스토리
CREATE TABLE isms_spec_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spec_id     UUID REFERENCES isms_specs(id) ON DELETE CASCADE,
  version     INT NOT NULL,
  snapshot    JSONB NOT NULL,                       -- 해당 버전의 전체 내용 스냅샷
  changed_by  UUID REFERENCES users(id),
  change_note TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### 8-3. 갭분석 테이블

```sql
-- 갭분석 결과 테이블
CREATE TABLE gap_analyses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  diagnostic_id   UUID REFERENCES diagnostics(id),
  -- 전체 통계
  total_controls  INT DEFAULT 80,
  compliant_count INT DEFAULT 0,                    -- 충족 항목 수
  partial_count   INT DEFAULT 0,                    -- 부분충족 항목 수
  gap_count       INT DEFAULT 0,                    -- 미충족 항목 수
  overall_score   NUMERIC(5,2) DEFAULT 0,           -- 전체 충족률 %
  -- 카테고리별 점수 (JSONB)
  category_scores JSONB,                            -- { "2.5": 72, "2.6": 50, ... }
  -- 항목별 상세 결과 (JSONB)
  control_results JSONB,                            -- { "2.6.2": { status, score, vulns } }
  -- 리포트
  pdf_url         TEXT,                             -- 생성된 PDF URL
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 취약점 ↔ ISMS 매핑 마스터 테이블
CREATE TABLE vuln_isms_mappings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vuln_type    TEXT NOT NULL,                       -- linux / windows / network / db
  check_id     TEXT NOT NULL,                       -- U-01, W-01 등
  control_id   TEXT REFERENCES isms_controls(id),  -- 2.6.2 등
  impact_level TEXT NOT NULL                        -- HIGH / MEDIUM / LOW
                 CHECK (impact_level IN ('HIGH','MEDIUM','LOW')),
  UNIQUE(vuln_type, check_id, control_id)
);
```

---

## 9. API 엔드포인트 전체 명세

### 9-1. 서버 진단 API

```
[자산 관리]
POST   /api/assets                     자산 등록
GET    /api/assets                     자산 목록 조회
GET    /api/assets/:id                 자산 상세 조회
PATCH  /api/assets/:id                 자산 수정
DELETE /api/assets/:id                 자산 삭제

[진단 실행]
POST   /api/diagnostics                신규 진단 시작 (asset_id 필요)
GET    /api/diagnostics                진단 목록 조회
GET    /api/diagnostics/:id            진단 상세 조회
GET    /api/diagnostics/:id/status     실시간 진행 상태 (폴링용)

[스크립트]
GET    /api/scripts/download           스크립트 다운로드 URL 발급
                                       ?type=linux&diagnostic_id=xxx

[결과 업로드 & 분석]
POST   /api/diagnostics/:id/upload     결과 파일 업로드
POST   /api/diagnostics/:id/analyze    AI 분석 수동 트리거 (자동도 가능)
GET    /api/diagnostics/:id/result     분석 결과 조회 (취약점 목록)
```

### 9-2. 평가 작성 API

```
POST   /api/evaluations                평가 저장/수정 (upsert)
                                       body: { diagnostic_id, check_id, ... }
GET    /api/evaluations?diagnostic_id  특정 진단의 평가 목록
GET    /api/evaluations/:id            평가 상세 조회
PATCH  /api/evaluations/:id/complete   이행 완료 처리
POST   /api/evaluations/ai-draft       AI 조치방안 초안 생성
                                       body: { check_id, current_value }
GET    /api/evaluations/export         평가 결과 엑셀 내보내기
                                       ?diagnostic_id=xxx&format=xlsx
```

### 9-3. 운영명세서 API

```
GET    /api/isms/controls              ISMS-P 80개 항목 목록 조회
GET    /api/isms/controls/:id          특정 항목 상세 (인증기준 포함)
GET    /api/isms/specs                 내 운영명세서 목록 (상태별 필터)
GET    /api/isms/specs/:controlId      특정 항목 운영명세서 조회
POST   /api/isms/specs                 운영명세서 저장 (임시저장)
PATCH  /api/isms/specs/:id             운영명세서 수정
POST   /api/isms/specs/:id/submit      검토 요청 제출
POST   /api/isms/specs/:id/files       증적 파일 업로드
DELETE /api/isms/specs/:id/files/:fid  증적 파일 삭제
GET    /api/isms/specs/:id/history     버전 히스토리 조회
POST   /api/isms/specs/ai-draft        AI 운영현황 초안 생성
                                       body: { control_id }
```

### 9-4. 갭분석 API

```
POST   /api/gap-analysis/calculate     갭분석 계산 실행
                                       body: { diagnostic_id }
GET    /api/gap-analysis/latest        최신 갭분석 결과 조회
GET    /api/gap-analysis/:id           특정 갭분석 결과 조회
GET    /api/gap-analysis/controls      ISMS 항목별 갭 상세 목록
                                       ?status=non_compliant (필터)
POST   /api/gap-analysis/report        갭분석 PDF 보고서 생성
GET    /api/gap-analysis/timeline      충족률 추이 (다중 진단 비교)
```

### 9-5. 관리자 — 운영명세서 검토 API

```
GET    /api/admin/isms-specs           검토 대기 목록
                                       ?status=submitted
GET    /api/admin/isms-specs/:id       명세서 상세 (이용자 입력 내용)
POST   /api/admin/isms-specs/:id/review 검토 결과 등록
                                       body: { result, comment }
                                       result: 'approved'|'conditional'|'rejected'
```

---

## 10. AI 분석 프롬프트 설계

### 10-1. 취약점 분석 시스템 프롬프트

```typescript
const SYSTEM_PROMPT_VULNERABILITY = `
당신은 CERT 취약점 분석 전문가입니다.
KISA(한국인터넷진흥원) 주요정보통신기반시설 기술적 취약점 분석·평가 상세가이드를
기반으로 서버 진단 결과를 분석하는 역할을 합니다.

분석 시 다음 원칙을 따르세요:
1. 각 취약점의 실제 위험도를 CVSS 기준으로 평가하세요
2. ISMS-P 인증기준과의 연관성을 명확히 매핑하세요
3. 구체적이고 실행 가능한 조치 방안을 한국어로 제시하세요
4. SMB(중소기업) 환경을 고려한 실용적인 가이드를 제공하세요

응답은 반드시 다음 JSON 형식으로만 반환하세요 (다른 텍스트 없이):
{
  "summary": {
    "total_vulns": 숫자,
    "critical": 숫자,
    "high": 숫자,
    "medium": 숫자,
    "low": 숫자,
    "safe": 숫자,
    "overall_risk_level": "CRITICAL|HIGH|MEDIUM|LOW",
    "executive_summary": "경영진용 2-3줄 요약"
  },
  "vulnerabilities": [
    {
      "check_id": "U-01",
      "title": "취약점명",
      "severity": "HIGH|MEDIUM|LOW",
      "risk_description": "위험성 상세 설명",
      "remediation": "조치 방안 (구체적 명령어 포함)",
      "isms_controls": ["2.6.2", "2.6.3"],
      "estimated_effort": "LOW|MEDIUM|HIGH",
      "priority": 1
    }
  ],
  "isms_mapping": {
    "2.6.2": {
      "status": "non_compliant|partial|compliant",
      "score": 점수(0-100),
      "related_checks": ["U-01", "U-04"]
    }
  },
  "recommendations": {
    "immediate": ["즉시 조치 필요 사항 목록"],
    "short_term": ["1개월 내 조치 권고"],
    "long_term": ["3개월 내 구조적 개선"]
  }
}
`;
```

### 10-2. 운영명세서 초안 생성 프롬프트

```typescript
const SYSTEM_PROMPT_SPEC_DRAFT = `
당신은 ISMS-P 인증 컨설턴트입니다.
주어진 취약점 진단 결과와 ISMS-P 인증기준 항목 정보를 바탕으로
운영명세서(구현 및 운영현황 기술서)의 초안을 작성하세요.

작성 원칙:
1. 현재 이행 현황을 객관적으로 기술 (과장 없이)
2. 취약점 진단에서 발견된 미흡 사항을 솔직하게 포함
3. 개선 계획은 구체적이고 실현 가능하게 작성
4. 인증기준의 요구사항 대비 현재 수준을 명확히 표현
5. 500자 내외로 간결하게 작성

응답 형식:
{
  "compliance_status": "compliant|partial|non_compliant",
  "situation_draft": "운영현황 초안 본문",
  "evidence_suggestion": "추천 증적 자료 목록",
  "improvement_plan_draft": "개선 계획 초안"
}
`;
```

### 10-3. 갭분석 인사이트 프롬프트

```typescript
const SYSTEM_PROMPT_GAP_INSIGHT = `
당신은 ISMS-P 인증 심사 전문가입니다.
갭분석 결과를 바탕으로 ISMS 인증 취득을 위한 
우선 조치 사항과 준비 로드맵을 제시하세요.

응답 형식:
{
  "readiness_score": 점수(0-100),
  "certification_readiness": "READY|ALMOST|NEEDS_WORK|NOT_READY",
  "top_gaps": ["최우선 해결 갭 항목 3개"],
  "roadmap": {
    "month_1": ["1개월 내 조치 사항"],
    "month_3": ["3개월 내 조치 사항"],
    "month_6": ["6개월 내 조치 사항"]
  },
  "key_insight": "핵심 인사이트 2-3문장"
}
`;
```

---

## 11. 진단 스크립트 설계

### 11-1. Linux 진단 스크립트 골격 (Shell)

```bash
#!/bin/bash
# ============================================================
# CERT SecuAudit v2.0 — Linux/Unix 취약점 진단 스크립트
# 기반: KISA 주요정보통신기반시설 기술적 취약점 분석·평가 상세가이드
# 사용법: sudo bash secuaudit_linux_v2.sh [DIAGNOSTIC_ID]
# 출력: /tmp/secuaudit_result_[날짜].json
# ============================================================

DIAGNOSTIC_ID="${1:-unknown}"
OUTPUT_FILE="/tmp/secuaudit_result_$(date +%Y%m%d_%H%M%S).json"
TOOL_VERSION="2.0.0"
SCAN_START=$(date -u +"%Y-%m-%dT%H:%M:%S+09:00")

# 색상 정의
RED='\033[0;31m'; YELLOW='\033[1;33m'; GREEN='\033[0;32m'; NC='\033[0m'

# root 권한 확인
if [[ $EUID -ne 0 ]]; then
  echo -e "${RED}[오류] 이 스크립트는 root 권한으로 실행해야 합니다.${NC}"
  echo "사용법: sudo bash secuaudit_linux_v2.sh"
  exit 1
fi

echo "================================================================"
echo "  CERT SecuAudit v${TOOL_VERSION} — Linux 취약점 진단 시작"
echo "================================================================"

# 결과 배열 초기화
declare -a RESULTS=()
VULN_COUNT=0; WARN_COUNT=0; SAFE_COUNT=0

# ─────────────────────────────────────────
# 항목별 점검 함수
# ─────────────────────────────────────────

# 결과 기록 함수
record_result() {
  local id="$1"        # U-01
  local category="$2"  # 계정관리
  local title="$3"     # 점검 항목명
  local result="$4"    # VULNERABLE / WARNING / SAFE
  local severity="$5"  # HIGH / MEDIUM / LOW
  local current="$6"   # 현재 설정값
  local expected="$7"  # 권고 설정값
  local evidence="$8"  # 발견 내용
  local command="$9"   # 사용한 명령어
  local isms="${10}"   # ISMS-P 매핑 항목

  case $result in
    VULNERABLE) ((VULN_COUNT++)); COLOR=$RED ;;
    WARNING)    ((WARN_COUNT++)); COLOR=$YELLOW ;;
    SAFE)       ((SAFE_COUNT++)); COLOR=$GREEN ;;
  esac

  echo -e "[${id}] ${title}: ${COLOR}${result}${NC}"

  # JSON 배열에 추가
  RESULTS+=("{
    \"id\": \"${id}\",
    \"category\": \"${category}\",
    \"title\": \"${title}\",
    \"result\": \"${result}\",
    \"severity\": \"${severity}\",
    \"current_value\": $(echo "${current}" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))'),
    \"expected_value\": $(echo "${expected}" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))'),
    \"evidence\": $(echo "${evidence}" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))'),
    \"command_used\": $(echo "${command}" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read().strip()))'),
    \"isms_p_mapping\": [$(echo "${isms}" | sed 's/,/\",\"/g; s/^/\"/; s/$/\"/' )]
  }")
}

# ─────────────────────────────────────────
# U-01: root 계정 원격 접속 제한
# ─────────────────────────────────────────
check_U01() {
  echo "[계정관리] U-01 점검 중..."
  local SSHD_CONF="/etc/ssh/sshd_config"
  local PERMIT=$(grep -E "^PermitRootLogin" "$SSHD_CONF" 2>/dev/null | awk '{print $2}')

  if [[ -z "$PERMIT" || "$PERMIT" == "yes" || "$PERMIT" == "without-password" ]]; then
    record_result "U-01" "계정관리" "root 계정 원격 접속 제한" \
      "VULNERABLE" "HIGH" \
      "PermitRootLogin ${PERMIT:-미설정}" \
      "PermitRootLogin no" \
      "${SSHD_CONF} 파일에서 PermitRootLogin ${PERMIT:-미설정} 확인" \
      "grep PermitRootLogin ${SSHD_CONF}" \
      "2.6.2,2.6.3"
  else
    record_result "U-01" "계정관리" "root 계정 원격 접속 제한" \
      "SAFE" "HIGH" \
      "PermitRootLogin ${PERMIT}" \
      "PermitRootLogin no" \
      "root SSH 접속 제한 설정 적용됨" \
      "grep PermitRootLogin ${SSHD_CONF}" \
      "2.6.2,2.6.3"
  fi
}

# ─────────────────────────────────────────
# U-02: 패스워드 복잡성 설정
# ─────────────────────────────────────────
check_U02() {
  echo "[계정관리] U-02 점검 중..."
  local PWQ_CONF=$(grep -E "pam_pwquality|pam_cracklib" /etc/pam.d/common-password 2>/dev/null)
  local MINLEN=$(echo "$PWQ_CONF" | grep -o 'minlen=[0-9]*' | cut -d= -f2)
  local MINCLASS=$(echo "$PWQ_CONF" | grep -o 'minclass=[0-9]*' | cut -d= -f2)

  if [[ -z "$PWQ_CONF" || "${MINLEN:-0}" -lt 8 ]]; then
    record_result "U-02" "계정관리" "패스워드 복잡성 설정" \
      "WARNING" "MEDIUM" \
      "minlen=${MINLEN:-미설정}, 복잡도 규칙 미설정" \
      "minlen=8 이상, 대소문자+숫자+특수문자 조합" \
      "/etc/pam.d/common-password pam_pwquality 설정 미흡" \
      "grep pam_pwquality /etc/pam.d/common-password" \
      "2.5.3,2.5.4"
  else
    record_result "U-02" "계정관리" "패스워드 복잡성 설정" \
      "SAFE" "MEDIUM" \
      "minlen=${MINLEN}, minclass=${MINCLASS:-설정됨}" \
      "minlen=8 이상" \
      "패스워드 복잡성 정책 적용됨" \
      "grep pam_pwquality /etc/pam.d/common-password" \
      "2.5.3,2.5.4"
  fi
}

# (U-03 ~ U-72 동일 패턴으로 구현)

# ─────────────────────────────────────────
# 모든 점검 실행
# ─────────────────────────────────────────
run_all_checks() {
  check_U01; check_U02
  # check_U03 ~ check_U72 순차 실행
}

# ─────────────────────────────────────────
# 메타 정보 수집
# ─────────────────────────────────────────
collect_meta() {
  HOSTNAME=$(hostname)
  IP=$(hostname -I | awk '{print $1}')
  OS=$(cat /etc/os-release | grep PRETTY_NAME | cut -d'"' -f2)
  KERNEL=$(uname -r)
  TOTAL=$((VULN_COUNT + WARN_COUNT + SAFE_COUNT))
  SCAN_END=$(date -u +"%Y-%m-%dT%H:%M:%S+09:00")
}

# ─────────────────────────────────────────
# JSON 최종 출력
# ─────────────────────────────────────────
generate_output() {
  local CHECKS_JSON=$(IFS=,; echo "${RESULTS[*]}")

  cat > "$OUTPUT_FILE" << EOF
{
  "meta": {
    "tool": "CERT SecuAudit",
    "version": "${TOOL_VERSION}",
    "diagnostic_id": "${DIAGNOSTIC_ID}",
    "os_type": "linux",
    "hostname": "${HOSTNAME}",
    "ip_address": "${IP}",
    "os_version": "${OS}",
    "kernel_version": "${KERNEL}",
    "scan_start": "${SCAN_START}",
    "scan_end": "${SCAN_END}",
    "total_checks": ${TOTAL}
  },
  "summary": {
    "vulnerable": ${VULN_COUNT},
    "warning": ${WARN_COUNT},
    "safe": ${SAFE_COUNT}
  },
  "checks": [${CHECKS_JSON}]
}
EOF

  echo ""
  echo "================================================================"
  echo "  진단 완료: 총 ${TOTAL}개 항목"
  echo "  🔴 위험: ${VULN_COUNT}개  🟡 주의: ${WARN_COUNT}개  🟢 양호: ${SAFE_COUNT}개"
  echo "  결과 파일: ${OUTPUT_FILE}"
  echo "================================================================"
  echo ""
  echo "➡️ 위 파일을 CERT SecuAudit 대시보드에 업로드하세요."
}

# 실행
run_all_checks
collect_meta
generate_output
```

### 11-2. Windows 스크립트 골격 (PowerShell)

```powershell
# ============================================================
# CERT SecuAudit v2.0 — Windows 취약점 진단 스크립트
# 사용법: PowerShell.exe -ExecutionPolicy Bypass -File secuaudit_windows_v2.ps1
# ============================================================

param([string]$DiagnosticId = "unknown")

$OutputFile = "C:\Temp\secuaudit_result_$(Get-Date -Format 'yyyyMMdd_HHmmss').json"
$Results = @()

# W-01: Administrator 계정 이름 변경
function Check-W01 {
  $admin = Get-LocalUser | Where-Object { $_.SID -like '*-500' }
  if ($admin.Name -eq 'Administrator') {
    return @{
      id = "W-01"; category = "계정관리"
      title = "Administrator 계정 이름 변경"
      result = "VULNERABLE"; severity = "MEDIUM"
      current_value = "Administrator (기본명 사용)"
      expected_value = "Administrator 외 다른 이름으로 변경"
      evidence = "기본 Administrator 계정명 사용 확인"
      isms_p_mapping = @("2.5.1", "2.5.5")
    }
  }
  return @{ id = "W-01"; result = "SAFE"; severity = "MEDIUM" }
}

# (W-02 ~ W-77 동일 패턴)

# 결과 JSON 출력
$Output = @{
  meta = @{
    tool = "CERT SecuAudit"; version = "2.0.0"
    os_type = "windows"
    hostname = $env:COMPUTERNAME
    os_version = (Get-WmiObject Win32_OperatingSystem).Caption
    scan_time = (Get-Date -Format "o")
    diagnostic_id = $DiagnosticId
  }
  summary = @{
    vulnerable = ($Results | Where-Object { $_.result -eq 'VULNERABLE' }).Count
    warning = ($Results | Where-Object { $_.result -eq 'WARNING' }).Count
    safe = ($Results | Where-Object { $_.result -eq 'SAFE' }).Count
  }
  checks = $Results
}

$Output | ConvertTo-Json -Depth 10 | Out-File -FilePath $OutputFile -Encoding UTF8
Write-Host "결과 파일 저장: $OutputFile"
```

---

## 12. 구현 우선순위 및 일정

### 12-1. 즉시 수행 (Week 1~2)

| 우선순위 | 작업 | 예상 공수 | 담당 |
|---------|------|----------|------|
| 🔴 P0 | Supabase Auth 연결 → 로그인 정상화 | 1일 | FE+BE |
| 🔴 P0 | DB 마이그레이션 (assets, diagnostics, evaluations, isms_specs, isms_controls, gap_analyses, vuln_isms_mappings) | 1일 | BE |
| 🔴 P0 | ISMS-P 80개 항목 시드 데이터 입력 | 0.5일 | BE |
| 🔴 P0 | 취약점↔ISMS 매핑 마스터 데이터 입력 | 0.5일 | BE |
| 🔴 P0 | Linux 진단 스크립트 완성 (72항목) | 3일 | Security |
| 🟠 P1 | Windows 진단 스크립트 (77항목) | 3일 | Security |
| 🟠 P1 | 스크립트 다운로드 API | 0.5일 | BE |
| 🟠 P1 | 결과 파일 업로드 API | 1일 | BE |

### 12-2. 단기 (Week 3~4)

| 우선순위 | 작업 | 예상 공수 |
|---------|------|----------|
| 🟠 P1 | Claude API 취약점 분석 연동 | 2일 |
| 🟠 P1 | 진단 결과 화면 구현 | 2일 |
| 🟠 P1 | 갭분석 계산 로직 구현 | 2일 |
| 🟠 P1 | 갭분석 화면 구현 (차트 포함) | 2일 |
| 🟡 P2 | 평가 작성 폼 화면 | 2일 |
| 🟡 P2 | 평가 저장 API | 1일 |

### 12-3. 중기 (Week 5~7)

| 우선순위 | 작업 | 예상 공수 |
|---------|------|----------|
| 🟠 P1 | 운영명세서 항목 트리 화면 | 2일 |
| 🟠 P1 | 운영현황 입력 폼 화면 | 3일 |
| 🟠 P1 | 증적 파일 업로드 연동 | 1일 |
| 🟠 P1 | AI 초안 생성 기능 | 1일 |
| 🟠 P1 | 관리자 검토·승인 화면 | 2일 |
| 🟡 P2 | 갭분석 PDF 보고서 생성 | 2일 |
| 🟡 P2 | 버전 히스토리 관리 | 1일 |
| 🟡 P2 | 이벤트 기반 알림 연동 (갭↔명세서) | 1일 |

### 12-4. 완료 기준 체크리스트

```
[서버 진단]
□ 자산 등록 → DB 저장 완료
□ 스크립트 다운로드 정상 작동 (Linux/Windows)
□ 결과 파일 업로드 → Storage 저장 완료
□ AI 분석 실행 → 취약점 목록 DB 저장 완료
□ 진단 결과 화면 정상 표시 (위험도별 분류)
□ ISMS-P 항목 매핑 화면 표시

[운영명세서]
□ 80개 항목 트리 탐색 정상 작동
□ 항목별 운영현황 입력 저장 완료
□ 증적 파일 첨부 정상 작동
□ AI 초안 생성 정상 작동
□ 검토 요청 제출 → 관리자 알림 발송
□ 버전 관리 (v1 → v2 증가)

[평가 작성]
□ 취약점별 평가 폼 입력·저장 완료
□ 위험도 조정 저장 완료
□ 조치 계획 수립 저장 완료
□ 이행 완료 체크 → 갭분석 자동 재계산

[갭분석]
□ 진단 완료 시 갭분석 자동 계산 실행
□ ISMS 80항목 충족률 계산 정확
□ 카테고리별 차트 정상 표시
□ 미충족 항목 → 운영명세서 연동 버튼 작동
□ 갭분석 PDF 보고서 생성 정상 작동
□ 이행 완료 시 갭분석 점수 재계산 자동 트리거
```

---

*본 보고서는 CERT Security Lab (주서트) 내부 구현 가이드 문서입니다.*  
*문서 버전: v1.0 | 최종 수정: 2026-05-24*  
*기준 가이드: KISA 주요정보통신기반시설 기술적 취약점 분석·평가 상세가이드 (2026) / ISMS-P 인증기준 안내서 (2023.11)*
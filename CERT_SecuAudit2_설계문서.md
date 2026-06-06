

**CERT SecurityAI Lab**

전체 시스템 설계 문서

KISA ISMS-P 기반 AI 취약점 진단 SaaS 플랫폼

작성: CERT Security Lab (주서트)  |  버전: v1.0  |  2026년 6월

# **1\. 문서 개요**

본 문서는 CERT SecurityAI Lab 서비스를 처음부터 설계 및 구현할 때 참조할 수 있도록 작성된 종합 설계 명세서입니다. 아키텍처, 데이터베이스 스키마, API 설계, 화면 구성, 스크립트 명세, 결제 연동, 관리자 기능 등 전체 시스템을 빠짐없이 기술합니다.

## **1.1 현재 서비스 현황 (audit2microsaas.vercel.app 기준)**

| 항목 | 내용 |
| ----- | ----- |
| 서비스명 | CERT SecurityAI Lab (구: SecuAudit AI) |
| 브랜드 | CERT Security Lab (주서트) |
| URL | https://audit2microsaas.vercel.app/ |
| 핵심 가치 | 5단계 흐름으로 취약점 자동 진단: 자산선택→스크립트 다운로드→서버실행→결과업로드→AI분석→보고서 |
| 현재 구현 | 랜딩페이지, 요금제 비교, 공지사항(미구현), 문의(기본폼), 회원가입/로그인 |
| 결제 | PayPal 링크 연동 (Pro, Enterprise) |
| 배포 | Vercel (Next.js 기반 추정) |

## **1.2 구현 목표 범위**

아래 기능들이 본 설계 문서 기준으로 새로 구현되어야 합니다.

| 기능 영역 | 세부 내용 | 비고 |
| ----- | ----- | ----- |
| 인증/회원관리 | 회원가입, 로그인, 역할(관리자/사용자) | JWT 기반 |
| 자산 관리 | 서버·네트워크 자산 등록, 수정, 삭제 | 필수 |
| 스크립트 관리 | 진단 스크립트 등록/배포/실행 안내 | 관리자 |
| 취약점 진단 | 결과 업로드 → AI 분석 → ISMS-P 매핑 | 핵심 |
| CVE/CWE 연동 | 제로데이 취약점 조회·매핑 | 외부 API |
| 운영명세서 | ISMS-P 기준별 현황 입력·승인 | Enterprise |
| 갭 분석 | ISMS-P 대비 Gap 분석·차트 | Enterprise |
| 보고서 | PDF 취약점 진단 보고서 출력 | Enterprise |
| 결제 | PayPal 결제 연동, 관리자 승인 | Pro/Ent |
| 공지사항 | 비로그인 공개, 관리자 작성 | 전체 |
| 문의하기 | 비로그인/로그인 모두 가능, 본인 내역만 조회 | 전체 |
| 관리자 콘솔 | 통계, 로그, 회원, 결제, 스크립트, 명세서 관리 | Admin |

# **2\. 시스템 아키텍처**

## **2.1 전체 구성도 (텍스트 다이어그램)**

┌─────────────────────────────────────────────────────────────────────┐

│                       CLIENT  (Browser / App)                       │

│   랜딩  ·  인증  ·  대시보드  ·  진단  ·  명세서  ·  관리자 콘솔   │

└───────────────────────────────┬─────────────────────────────────────┘

                                │ HTTPS

┌───────────────────────────────▼─────────────────────────────────────┐

│                     NEXT.JS API ROUTES (or FastAPI)                 │

│  /api/auth   /api/assets   /api/scripts   /api/diagnosis            │

│  /api/reports  /api/notices  /api/contact  /api/admin               │

└────┬──────────────────┬────────────────────┬────────────────────────┘

     │                  │                    │

┌────▼────┐       ┌─────▼──────┐     ┌──────▼──────────────┐

│  Supabase│       │  AI Engine │     │  External APIs      │

│  (DB/Auth│       │  (Claude / │     │  PayPal  NVD(CVE)   │

│   Storage│       │   GPT-4o)  │     │  KISA Vuln DB       │

└──────────┘       └────────────┘     └─────────────────────┘

  PostgreSQL          취약점분석           결제·취약점 데이터

## **2.2 기술 스택**

| 계층 | 기술 | 역할 및 비고 |
| ----- | ----- | ----- |
| Frontend | Next.js 14 (App Router) | SSR/CSR 혼용, React 18 |
| UI Framework | Tailwind CSS \+ shadcn/ui | 다크 네이비·시안 테마 |
| Backend API | Next.js API Routes (or FastAPI) | RESTful, JWT 인증 미들웨어 |
| Database | Supabase (PostgreSQL) | RLS 정책, Edge Functions |
| Auth | Supabase Auth \+ JWT | 역할: admin / pro / free |
| File Storage | Supabase Storage | 진단 결과 파일(.txt/.log) 업로드 |
| AI Engine | Claude API (claude-sonnet-4) | 취약점 분석, ISMS-P 매핑 |
| Payment | PayPal NCP | Pro $69/월, Enterprise $499/월 |
| Vulnerability DB | NVD CVE API v2.0 (NIST) | 제로데이 CVE/CWE 조회 |
| Deployment | Vercel | CI/CD, 환경변수 관리 |
| Monitoring | Vercel Analytics \+ Sentry | 오류 추적, 이상 로그 감지 |

## **2.3 배포 환경 및 환경변수**

| 환경변수 키 | 설명 |
| ----- | ----- |
| NEXT\_PUBLIC\_SUPABASE\_URL | Supabase 프로젝트 URL |
| NEXT\_PUBLIC\_SUPABASE\_ANON\_KEY | Supabase Public Key |
| SUPABASE\_SERVICE\_ROLE\_KEY | 서버사이드 관리자 Key (비공개) |
| ANTHROPIC\_API\_KEY | Claude AI API Key |
| PAYPAL\_CLIENT\_ID | PayPal 결제 Client ID |
| PAYPAL\_SECRET | PayPal Secret (서버사이드) |
| NVD\_API\_KEY | NIST NVD CVE API Key (선택) |
| NEXT\_PUBLIC\_APP\_URL | 배포 도메인 (콜백 URL용) |

# **3\. 데이터베이스 스키마 (Supabase / PostgreSQL)**

## **3.1 users (회원 테이블)**

| 컬럼명 | 타입 | 제약 | 설명 |
| ----- | ----- | ----- | ----- |
| id | uuid | PK | Supabase Auth UID와 동일 |
| email | text | NOT NULL | 로그인 이메일 |
| name | text |  | 이름 또는 회사명 |
| role | text DEFAULT 'free' |  | 'admin' | 'enterprise' | 'pro' | 'free' |
| plan | text DEFAULT 'free' |  | 현재 구독 플랜 |
| plan\_expires\_at | timestamptz |  | 플랜 만료일 |
| is\_active | bool DEFAULT true |  | 계정 활성 여부 |
| created\_at | timestamptz |  | 가입일 |
| updated\_at | timestamptz |  | 최종 수정일 |

## **3.2 assets (자산 테이블)**

| 컬럼명 | 타입 | 제약 | 설명 |
| ----- | ----- | ----- | ----- |
| id | uuid | PK | 자산 고유 ID |
| user\_id | uuid | FK→users | 소유 사용자 |
| asset\_name | text | NOT NULL | 자산명 (서버명 등) |
| asset\_type | text |  | 'linux'|'windows\_server'|'windows\_pc'|'mac'|'network'|'cloud' |
| os\_type | text |  | 'ubuntu'|'centos'|'rhel'|'windows'|'macos'|'other' |
| ip\_address | text |  | 서버 IP (내부/외부) |
| location | text |  | 자산 위치 (IDC, 사무실 등) |
| manager\_name | text |  | 자산 관리자 성명 |
| manager\_contact | text |  | 관리자 연락처 |
| responsible\_name | text |  | 자산 책임자 성명 |
| responsible\_contact | text |  | 책임자 연락처 |
| description | text |  | 자산 설명 및 용도 |
| is\_active | bool DEFAULT true |  | 활성 여부 |
| created\_at | timestamptz |  | 등록일 |

## **3.3 scripts (진단 스크립트 테이블)**

| 컬럼명 | 타입 | 제약 | 설명 |
| ----- | ----- | ----- | ----- |
| id | uuid | PK | 스크립트 고유 ID |
| name | text | NOT NULL | 스크립트명 |
| target\_type | text |  | 'linux'|'windows\_server'|'windows\_pc'|'mac'|'network'|'cloud' |
| os\_detail | text |  | 'ubuntu'|'centos'|'rhel'|'windows2019'|'macos'|'cisco'|'aws' |
| version | text |  | 스크립트 버전 (예: v1.3) |
| script\_content | text | NOT NULL | 실제 스크립트 내용 (Shell/PowerShell/VBS) |
| description | text |  | 스크립트 설명 |
| is\_active | bool DEFAULT true |  | 배포 여부 |
| created\_by | uuid | FK→users | 등록 관리자 ID |
| created\_at | timestamptz |  | 등록일 |
| updated\_at | timestamptz |  | 최종 수정일 |

## **3.4 diagnoses (진단 결과 테이블)**

| 컬럼명 | 타입 | 제약 | 설명 |
| ----- | ----- | ----- | ----- |
| id | uuid | PK | 진단 고유 ID |
| asset\_id | uuid | FK→assets | 진단 대상 자산 |
| user\_id | uuid | FK→users | 진단 수행 사용자 |
| script\_id | uuid | FK→scripts | 사용된 스크립트 |
| raw\_result\_path | text |  | Storage 업로드 경로 (.txt/.log) |
| ai\_analysis | jsonb |  | AI 분석 결과 JSON |
| vulnerabilities | jsonb |  | 발견된 취약점 배열 \[{cve\_id, severity, title, ...}\] |
| isms\_mapping | jsonb |  | ISMS-P 항목 매핑 결과 |
| risk\_score | int |  | 위험 점수 (0\~100) |
| status | text DEFAULT 'pending' |  | 'pending'|'analyzing'|'completed'|'failed' |
| created\_at | timestamptz |  | 진단 요청일 |
| completed\_at | timestamptz |  | 분석 완료일 |

## **3.5 나머지 핵심 테이블 목록**

| 테이블명 | 주요 컬럼 및 용도 |
| ----- | ----- |
| notices | id, title, content, category, is\_public, publish\_start\_at, publish\_end\_at, created\_by → 공지사항 |
| contacts | id, user\_id(nullable), name, email, content, status(open/closed), reply → 문의하기 |
| payments | id, user\_id, plan, amount, currency, paypal\_txn\_id, status(pending/approved/rejected), approved\_by → 결제 |
| reports | id, diagnosis\_id, user\_id, pdf\_path, report\_type(diagnosis/gap/spec), created\_at → 보고서 |
| operations\_specs | id, user\_id, year, field, area, item\_count, status(draft/submitted/approved/rejected), approved\_by, comment → 운영명세서 |
| spec\_items | id, spec\_id, domain, category, detail, is\_operating, cert\_type, current\_status, related\_docs, records → 명세서 항목 |
| cve\_cache | id, cve\_id, cwe\_id, severity, cvss\_score, description, published\_at, fetched\_at → CVE 캐시 |
| audit\_logs | id, user\_id, action, resource, detail, ip\_address, user\_agent, created\_at → 감사 로그 |
| system\_logs | id, level(info/warn/error/critical), source, message, created\_at → 시스템 로그 |

# **4\. API 설계 (RESTful)**

## **4.1 인증 API**

| 메서드 | 경로 | 인증 | 설명 |
| ----- | ----- | ----- | ----- |
| POST | /api/auth/register | 없음 | 회원가입 (이름, 이메일, 비밀번호) |
| POST | /api/auth/login | 없음 | 로그인 → JWT 발급 |
| POST | /api/auth/logout | JWT | 로그아웃 |
| GET | /api/auth/me | JWT | 현재 로그인 사용자 정보 |
| PUT | /api/auth/password | JWT | 비밀번호 변경 |

## **4.2 자산 API**

| 메서드 | 경로 | 권한 | 설명 |
| ----- | ----- | ----- | ----- |
| GET | /api/assets | JWT | 내 자산 목록 조회 |
| POST | /api/assets | JWT | 자산 등록 (자산명, IP, 위치, 관리자, 책임자 등) |
| GET | /api/assets/:id | JWT+소유 | 자산 상세 조회 |
| PUT | /api/assets/:id | JWT+소유 | 자산 수정 |
| DELETE | /api/assets/:id | JWT+소유 | 자산 삭제 |

## **4.3 진단 API**

| 메서드 | 경로 | 권한 | 설명 |
| ----- | ----- | ----- | ----- |
| GET | /api/scripts | JWT | 자산 유형별 스크립트 목록 (다운로드 포함) |
| POST | /api/diagnosis/upload | JWT | 진단 결과 파일 업로드 (multipart) |
| POST | /api/diagnosis/:id/analyze | JWT | AI 분석 시작 (비동기) |
| GET | /api/diagnosis/:id | JWT+소유 | 진단 결과 조회 |
| GET | /api/diagnosis | JWT | 진단 이력 목록 |
| GET | /api/cve/search | JWT | CVE 검색 (keyword, severity) |
| GET | /api/cve/asset/:id | JWT | 자산 유형 관련 CVE 목록 |

## **4.4 공지사항 API**

| 메서드 | 경로 | 권한 | 설명 |
| ----- | ----- | ----- | ----- |
| GET | /api/notices | 없음 | 공개 공지사항 목록 (비로그인 가능) |
| GET | /api/notices/:id | 없음 | 공지사항 상세 (공개 기간 내) |
| POST | /api/admin/notices | Admin | 공지사항 등록 |
| PUT | /api/admin/notices/:id | Admin | 공지사항 수정 |
| DELETE | /api/admin/notices/:id | Admin | 공지사항 삭제 |

## **4.5 문의하기 API**

| 메서드 | 경로 | 권한 | 설명 |
| ----- | ----- | ----- | ----- |
| POST | /api/contact | 없음 | 문의 제출 (비로그인 포함, user\_id nullable) |
| GET | /api/contact/mine | JWT | 내 문의 내역 조회 (본인 것만) |
| GET | /api/admin/contacts | Admin | 전체 문의 목록 조회 |
| PUT | /api/admin/contacts/:id/reply | Admin | 답변 등록 |

## **4.6 결제 API**

| 메서드 | 경로 | 권한 | 설명 |
| ----- | ----- | ----- | ----- |
| POST | /api/payment/create-order | JWT | PayPal 주문 생성 |
| POST | /api/payment/capture | JWT | 결제 승인 캡처 (PayPal 콜백) |
| GET | /api/payment/history | JWT | 결제 이력 조회 |
| GET | /api/admin/payments | Admin | 전체 결제 목록 |
| PUT | /api/admin/payments/:id/approve | Admin | 결제 수동 승인 (플랜 업그레이드) |
| PUT | /api/admin/payments/:id/reject | Admin | 결제 반려 |

# **5\. 화면 구성 (Page Map)**

## **5.1 공개 페이지 (비로그인 접근 가능)**

| 경로 | 설명 |
| ----- | ----- |
| / | 랜딩페이지: 5단계 흐름, 핵심 가치, 요금제 CTA |
| /pricing-comparison | 요금제 비교: Free/Pro($69)/Enterprise($499), PayPal 링크 버튼 |
| /notices | 공지사항 목록 \+ 상세 (공개 기간 내 비로그인 열람 가능) |
| /contact | 문의하기: 비로그인 시 이름+이메일+내용, 로그인 시 내역 탭 포함 |
| /terms | 이용약관 |
| /privacy | 개인정보처리방침 & 보안정책 |
| /auth/register | 회원가입: 이름/이메일/비밀번호 |
| /auth/login | 로그인 |

## **5.2 사용자 인증 후 페이지**

| 경로 | 플랜 | 설명 |
| ----- | ----- | ----- |
| /dashboard | 전체 | 요약 대시보드: 자산수, 최근 진단, 위험점수 |
| /assets | 전체 | 자산 목록 \+ 등록/수정/삭제 |
| /assets/new | 전체 | 자산 등록 폼 (이름, 유형, IP, 위치, 관리자, 책임자) |
| /diagnosis | 전체 | 진단 목록 \+ 새 진단 시작 |
| /diagnosis/new | 전체 | 스크립트 다운로드 → 결과 업로드 → AI 분석 요청 |
| /diagnosis/:id | 전체 | 진단 상세: 취약점 목록, ISMS-P 매핑, 위험점수 |
| /reports | Enterprise | 보고서 목록 및 PDF 다운로드 |
| /gap-analysis | Enterprise | ISMS-P Gap 분석: 분야별 점수 차트 |
| /operations-spec | Enterprise | 운영명세서 작성/조회 |
| /operations-spec/new | Enterprise | 연도별 명세서 신규 작성 |
| /operations-spec/:id | Enterprise | 명세서 상세 (항목별 입력) |
| /contact/mine | 전체 | 내 문의 내역 조회 |
| /settings | 전체 | 개인정보, 비밀번호 변경, 구독 관리 |

## **5.3 관리자 페이지 (/admin/\*)**

| 경로 | 기능 |
| ----- | ----- |
| /admin/dashboard | 통합 통계: 가입자, 진단 수, 결제 현황, 이상 로그 요약 |
| /admin/users | 회원 목록, 임의 추가/수정/삭제, 플랜 변경, 페이지 접근 권한 조정 |
| /admin/payments | 결제 목록, 수동 승인/반려, 추가/수정/삭제 |
| /admin/scripts | 진단 스크립트 등록/수정/삭제/배포 관리 |
| /admin/notices | 공지사항 등록/수정/삭제, 공개 기간 설정 |
| /admin/contacts | 전체 문의 목록, 답변 등록 |
| /admin/reports | 전체 보고서 목록 및 삭제 |
| /admin/spec | 운영명세서 전체 목록, 승인/반려/코멘트 |
| /admin/logs | 감사로그 (사용자 행위), 시스템로그 (이상탐지), 관리자 행위로그 |
| /admin/cve | CVE/CWE 캐시 관리, 수동 업데이트 트리거 |

# **6\. 요금제 및 결제**

## **6.1 요금제 비교**

| 기능 | Free | Pro $69/월 | Enterprise $499/월 |
| ----- | ----- | ----- | ----- |
| 자산 등록 | 1개 | 무제한 | 무제한 |
| 스크립트 진단 | 1회 | 무제한 | 무제한 |
| AI 분석 | 1회 | 무제한 | 무제한 |
| 기본 대시보드 | ✓ | ✓ | ✓ |
| 조치 가이드 | 제한 | 전체 | 전체 |
| 팀 협업 | ✗ | 3인 | 무제한 |
| 정기 진단 예약 | ✗ | ✓ | ✓ |
| 보고서 (PDF) | ✗ | ✗ | ✓ |
| ISMS-P Gap 분석 | ✗ | ✗ | ✓ |
| 운영명세서 관리 | ✗ | ✗ | ✓ |
| 전문가 컨설팅 | ✗ | ✗ | ✓ |
| 24/7 기술지원 | ✗ | ✗ | ✓ |
| 화이트라벨 리포트 | ✗ | ✗ | ✓ |
| 전담 매니저 | ✗ | ✗ | ✓ |
| 결제 방식 | 무료 | PayPal NCP | PayPal NCP |

## **6.2 PayPal 결제 연동 구현**

① 사용자가 요금제 버튼 클릭 → PayPal 결제 페이지 리다이렉트

② 결제 완료 시 PayPal이 return\_url 또는 IPN으로 콜백 전송

③ /api/payment/capture 엔드포인트에서 PayPal API 검증

④ 검증 성공 → payments 테이블에 pending 상태로 저장

⑤ 관리자가 /admin/payments에서 확인 후 \[승인\] 클릭 → user plan 업그레이드

⑥ 결제 완료 이메일 발송 (선택: Resend / SendGrid)

**ℹ 참고:** Pro 결제 PayPal URL: https://www.paypal.com/ncp/payment/VN5XKUZJDP9NNEnterprise 결제 PayPal URL: https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2

# **7\. 진단 스크립트 명세**

## **7.1 스크립트 목록 (우선순위 순)**

| \# | 대상 | 파일명 | 점검 항목 개요 |
| ----- | ----- | ----- | ----- |
| 1 | Ubuntu 20/22 | cert\_ubuntu.sh | 계정/권한, SSH설정, 패스워드정책, 파일권한, 네트워크, 서비스, 로그 |
| 2 | CentOS 7/8 | cert\_centos.sh | SELinux, 방화벽(firewalld), yum 보안업데이트, 계정정책 |
| 3 | 일반 Linux | cert\_linux.sh | POSIX 호환 범용 점검, 공통 보안 기준 |
| 4 | Windows Server | cert\_winserver.ps1 | PowerShell: 계정, GPO, 이벤트로그, 서비스, 방화벽, 업데이트 |
| 5 | Windows PC | cert\_winpc.ps1 | 엔드포인트 보안: AV, BitLocker, 자동업데이트, USB정책 |
| 6 | macOS | cert\_macos.sh | Gatekeeper, FileVault, 방화벽, SIP, 원격접속, 공유설정 |
| 7 | 네트워크 장비 | cert\_network.sh | SSH버전, Telnet 비활성화, ACL, 배너, NTP, SNMP 커뮤니티 |
| 8 | 클라우드 (AWS) | cert\_aws.sh | IAM정책, S3 퍼블릭접근, SG 과다허용, CloudTrail, MFA |
| 9 | 클라우드 (Azure) | cert\_azure.ps1 | RBAC, 스토리지 암호화, NSG, 감사로그, MFA |
| 10 | 클라우드 (GCP) | cert\_gcp.sh | IAM 역할, 버킷 공개접근, VPC 방화벽, 로그 싱크 |

## **7.2 Linux/Unix 공통 점검 항목 (cert\_ubuntu.sh 기준)**

| No | 점검 항목 | 점검 명령어/방법 |
| ----- | ----- | ----- |
| U-01 | root 계정 원격 로그인 금지 | grep "^PermitRootLogin" /etc/ssh/sshd\_config |
| U-02 | 패스워드 최소 길이 (8자 이상) | grep "^PASS\_MIN\_LEN" /etc/login.defs |
| U-03 | 패스워드 최대 유효기간 (90일) | grep "^PASS\_MAX\_DAYS" /etc/login.defs |
| U-04 | /etc/passwd 파일 권한 (644) | stat \-c "%a %n" /etc/passwd |
| U-05 | /etc/shadow 파일 권한 (000 or 400\) | stat \-c "%a %n" /etc/shadow |
| U-06 | 불필요한 서비스 비활성화 | systemctl list-unit-files \--state=enabled |
| U-07 | 방화벽(UFW/iptables) 활성화 | ufw status / iptables \-L \-n |
| U-08 | SSH 포트 변경 여부 (22 외) | grep "^Port" /etc/ssh/sshd\_config |
| U-09 | SUID/SGID 파일 목록 | find / \-perm \-4000 \-o \-perm \-2000 2\>/dev/null |
| U-10 | 불필요한 계정 존재 여부 | awk \-F: "$3 \>= 1000 {print $1}" /etc/passwd |
| U-11 | 로그 설정 (syslog/rsyslog) | grep \-v "^\#" /etc/rsyslog.conf | grep \-v "^$" |
| U-12 | cron 권한 파일 존재 여부 | ls \-la /etc/cron.allow /etc/cron.deny 2\>&1 |
| U-13 | 전송 암호화 (TLS) 확인 | openssl s\_client \-connect localhost:443 2\>&1 | head \-5 |
| U-14 | 커널 보안 파라미터 | sysctl net.ipv4.ip\_forward kernel.randomize\_va\_space |

## **7.3 스크립트 출력 형식 (결과 파일 표준)**

모든 스크립트는 아래 형식으로 결과를 출력합니다. 이 형식을 AI 분석 프롬프트 입력으로 사용합니다.

\=== CERT SecurityAI Lab Diagnosis Result \===

TOOL\_VERSION: 1.3

OS\_TYPE: ubuntu

OS\_VERSION: 22.04

HOSTNAME: prod-web-01

IP\_ADDRESS: 192.168.1.10

SCAN\_DATE: 2026-06-01 14:32:00 KST

\========================================

\[CHECK\] U-01: root SSH login

\[RESULT\] FAIL \- PermitRootLogin yes

\[DETAIL\] /etc/ssh/sshd\_config line 32: PermitRootLogin yes

\----------------------------------------

\[CHECK\] U-02: Password minimum length

\[RESULT\] PASS \- PASS\_MIN\_LEN=8

\----------------------------------------

# **8\. AI 분석 엔진 (Claude API 연동)**

## **8.1 분석 흐름**

① 사용자가 진단 결과 파일 업로드 → Supabase Storage 저장

② /api/diagnosis/:id/analyze 호출 → 결과 파일 내용 로드

③ CVE 캐시 테이블에서 관련 취약점 매핑 데이터 조회

④ Claude API 호출 (아래 프롬프트 구조)

⑤ JSON 응답 파싱 → diagnoses 테이블 ai\_analysis 컬럼 저장

⑥ ISMS-P 매핑 테이블 업데이트

⑦ 위험 점수(0\~100) 계산 및 저장

## **8.2 AI 프롬프트 구조**

**ℹ 참고:** Claude API 호출 시 system \+ user 메시지 구조를 사용합니다.

SYSTEM:

당신은 KISA 기반 서버 취약점 분석 전문가입니다.

주어진 진단 결과를 분석하여 아래 JSON 형식으로만 응답하세요.

{

  "summary": "전체 요약 (한글)",

  "risk\_score": 0\~100,

  "vulnerabilities": \[

    {

      "check\_id": "U-01",

      "title": "취약점명",

      "severity": "critical|high|medium|low|info",

      "description": "설명",

      "cve\_id": "CVE-xxxx-xxxx (해당시)",

      "isms\_p\_item": "2.9.1",

      "recommendation": "조치 방법"

    }

  \],

  "isms\_mapping": {

    "2.9.1": {"status": "partial", "items": \["U-01"\]}

  }

}

## **8.3 CVE/CWE 제로데이 취약점 연동**

| 항목 | 내용 |
| ----- | ----- |
| 데이터 소스 | NIST NVD CVE API v2.0 (https://services.nvd.nist.gov/rest/json/cves/2.0) |
| 업데이트 주기 | 일 1회 자동 동기화 (Vercel Cron 또는 외부 Cron) |
| 검색 필터 | OS 유형, CVSS 점수, 공개일, 키워드 |
| 자산 매핑 | 자산 os\_type 기준으로 관련 CVE 자동 필터링 |
| 캐시 저장 | cve\_cache 테이블에 저장, 90일 이상 경과 항목 삭제 |
| AI 분석 활용 | 진단 결과 분석 시 해당 자산 관련 최신 CVE 컨텍스트 주입 |

# **9\. 공지사항 & 문의하기 기능**

## **9.1 공지사항**

| 요구사항 | 구현 방법 |
| ----- | ----- |
| 비로그인 열람 | notices 테이블 is\_public=true \+ 현재 시각이 publish\_start\_at \~ publish\_end\_at 범위 내인 경우 인증 없이 반환 |
| 카테고리 필터 | 전체 / 공지 / 업데이트 / 점검 / 보안 (프론트 탭 UI) |
| 관리자 전용 등록 | POST /api/admin/notices: JWT \+ role=admin 미들웨어 적용 |
| 공개 기간 설정 | publish\_start\_at, publish\_end\_at 컬럼으로 공개 기간 제어 |

## **9.2 문의하기**

| 요구사항 | 구현 방법 |
| ----- | ----- |
| 비로그인 문의 | contacts 테이블 user\_id 컬럼 nullable 설계, 이름+이메일 필수 입력 |
| 로그인 문의 | JWT 검증 후 user\_id 자동 기록, 이름/이메일 자동 채움 |
| 본인 내역만 조회 | GET /api/contact/mine: WHERE user\_id \= 현재 사용자 OR email \= 현재 이메일 |
| 관리자 답변 | reply 컬럼에 답변 내용 저장, status를 closed로 변경, 이메일 알림 발송 |

# **10\. 운영명세서 기능**

## **10.1 운영명세서 개요**

ISMS-P 인증 심사를 위해 보안담당자가 매년 작성하고 보안책임자가 검토·승인하는 문서입니다. Enterprise 플랜 전용 기능입니다.

## **10.2 운영명세서 필드 구성**

| 필드 | 입력 주체 | 설명 |
| ----- | ----- | ----- |
| 분야 | 시스템 고정 | 관리체계 / 보호대책 / 개인정보 처리단계별 요구사항 |
| 항목 | 시스템 고정 | 인증기준 항목명 (예: 관리체계 기반 마련) |
| 상세내용 | 시스템 고정 | 항목별 세부 인증기준 설명 |
| ① 운영여부 | 사용자 입력 | Y/N/N/A 선택 (관리체계는 모두 필수=Y) |
| ② 인증구분 | 사용자 입력 | ISMS / ISMS-P / ISMS\&ISMS-P 중 선택 |
| ③ 운영현황 | 사용자 입력 | 6하원칙 기반 상세 운영 내용 서술 |
| ④ 관련문서 | 사용자 입력 | 정책, 규정, 지침 등 문서 제목 및 장/절/조 표시 |
| ⑤ 기록 | 사용자 입력 | 증적자료 파일명, 번호, 시스템 위치 등 |

## **10.3 작성 및 승인 워크플로우**

1\. 보안담당자: 운영명세서 신규 작성 → 각 항목별 ①\~⑤ 입력

2\. 보안담당자: \[제출\] 버튼 클릭 → status \= submitted

3\. 보안책임자 (또는 관리자): 명세서 검토

4\. 보안책임자: \[승인\] 또는 \[반려\] \+ 코멘트 작성 → status \= approved / rejected

5\. 승인 완료 시 → \[PDF 출력\] 버튼 활성화

6\. \[갭분석 리포트 출력\] 버튼 활성화

## **10.4 갭분석 결과 표 구조**

| 분야 | 영역 | 항목수 | Yes | Partial | No | NA | 평가결과 |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 관리체계 | 관리체계 기반 마련 | 18 | 18 | 0 | 0 | 0 | 100점 |
| 관리체계 | 위험관리 | 16 | 16 | 0 | 0 | 0 | 100점 |
| 관리체계 | 관리체계 운영 | 6 | 6 | 0 | 0 | 0 | 100점 |
| 관리체계 | 관리체계 점검 및 개선 | 8 | 8 | 0 | 0 | 0 | 100점 |
| 보호대책 | 정책·조직·자산 관리 | 10 | 10 | 0 | 0 | 0 | 100점 |
| 보호대책 | 인적 보안 | 22 | 22 | 0 | 0 | 0 | 100점 |
| 보호대책 | 암호화 적용 | 8 | 6 | 2 | 0 | 0 | 88점 |
| 보호대책 | 시스템·서비스 운영관리 | 29 | 28 | 1 | 0 | 0 | 98점 |
| 전체 | 합계 | 263 | 260 | 3 | 0 | 0 | 99점 |

※ 평가결과 산식: (Yes×1.0 \+ Partial×0.5) / (전체항목 \- NA) × 100

# **11\. 관리자 기능 상세**

## **11.1 통합 통계 대시보드**

| 지표 | 내용 |
| ----- | ----- |
| 신규 가입자 | 일/주/월별 가입 추이 (라인 차트) |
| 진단 수행 현황 | OS 유형별 진단 건수 (파이 차트) |
| 결제 현황 | 플랜별 구독자 수, 월간 매출 (막대 차트) |
| 이상 로그 | Critical/Error 수준 로그 최근 10건 |
| 미처리 문의 | status=open 문의 건수 |
| 미승인 결제 | status=pending 결제 건수 |

## **11.2 회원 관리**

\- 전체 회원 목록 조회 (검색, 필터 포함)

\- 임의 회원 추가 (관리자가 직접 계정 생성)

\- 회원 정보 수정 (이름, 이메일, 역할, 플랜)

\- 회원 삭제 (소프트 삭제: is\_active=false)

\- 페이지 접근 권한 조정: 특정 메뉴 숨김/표시 (user\_page\_access 컬럼 JSON 저장)

## **11.3 로그 관리**

| 로그 유형 | 기록 시점 및 내용 |
| ----- | ----- |
| 사용자 행위 로그 | 로그인, 자산등록, 진단실행, 파일업로드, 설정변경 등 모든 API 요청 |
| 관리자 행위 로그 | 관리자 콘솔에서 수행한 모든 작업 (회원수정, 결제승인, 공지등록 등) |
| 이상 로그 | 로그인 5회 실패, 비정상 파일 업로드, 권한 없는 접근 시도 등 |
| 시스템 로그 | AI 분석 오류, CVE 동기화 오류, 스토리지 오류 등 |

# **12\. 보안 구현 정책**

| 보안 항목 | 구현 방법 |
| ----- | ----- |
| 인증 | Supabase Auth JWT, 만료 1시간, Refresh Token 7일 |
| 권한 제어 | Supabase RLS 정책 적용 (user\_id 기반 행 수준 보안) |
| 비밀번호 | bcrypt 해시 (Supabase Auth 내부 처리) |
| 파일 업로드 | 확장자 제한 (.txt, .log, .csv), 크기 제한 (10MB), MIME 검사 |
| API 보안 | Rate Limiting (Vercel Edge), CORS 설정, CSRF Token |
| 데이터 전송 | HTTPS 강제 (Vercel 자동 SSL) |
| 관리자 접근 | role=admin 미들웨어 \+ IP 허용목록 (선택) |
| 로그 보존 | 감사 로그 1년 보존, 시스템 로그 90일 보존 |

# **13\. 구현 우선순위 로드맵**

| 단계 | 기간 | 구현 항목 |
| ----- | ----- | ----- |
| 1단계 | 1\~2주차 | DB 스키마 생성, Supabase 연동, 인증(가입/로그인), 랜딩/요금제 페이지 완성 |
| 2단계 | 3\~4주차 | 자산 등록/관리, 스크립트 다운로드, 결과 업로드, 기본 대시보드 |
| 3단계 | 5\~6주차 | AI 분석 연동 (Claude API), 취약점 리포트, CVE 캐시 구축 |
| 4단계 | 7\~8주차 | 공지사항, 문의하기, PayPal 결제 연동, 관리자 기본 콘솔 |
| 5단계 | 9\~10주차 | 운영명세서, 갭분석, PDF 보고서 출력 (Enterprise) |
| 6단계 | 11\~12주차 | 통합 로그, 통계 대시보드, Windows/Mac/Network/Cloud 스크립트 추가 |


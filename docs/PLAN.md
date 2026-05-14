# PLAN.md - CERTLAB AI Inc. 보안 진단 플랫폼 v1.2 (전문 진단 서비스)

**프로젝트명:** CERTLAB AI Inc. (SecuAudit AI Platform)  
**버전:** v1.2.0  
**작성일:** 2026년 5월 14일  
**작성자:** 코서트 부장

---

## 1. 현재 상태 분석

### 1.1 구현 완료 (v1.2)
- ✅ **8개 자산 유형** 지원 (UNIX/Windows/PC/네트워크/보안장비/클라우드)
- ✅ **25+ 전문 체크 항목** (UNIX/Linux 기준)
- ✅ **상세 취약점 분석** - 원인, 영향, 조치 가이드
- ✅ **ISMS-P/ISO 27001 매핑** - 각 취약점별 통제항목 연결
- ✅ **제로daya 취약점 탐지** - CVE 데이터베이스 + IOC 패턴
- ✅ **종합 보고서 생성** - Executive Summary, 권고사항, 컴플라이언스 대시보드

### 1.2 서비스 특징
| 구분 | 기존 | 개선 후 |
|------|------|----------|
| 체크 항목 | 10개 | 25개+ |
| 결과 보고서 | 취약점 리스트 | 상세 분석 + 영향 + 조치 |
| 컴플라이언스 | 단순 매핑 | ISMS-P 114항목 + ISO 27001 114항목 |
| 제로daya | basic | CVE + IOC + CVSS |

---

## 2. 구현 파일 목록

### 2.1 전문 파서
```
src/lib/parser/
├── unix-parser.ts         # 25+ 체크, 상세 분석
├── windows-parser.ts      # Windows 보안 점검
├── network-parser.ts      # 네트워크 장비 설정
├── security-parser.ts    # 보안장비 설정
├── cloud-parser.ts       # 클라우드 보안
└── zero-day-scanner.ts   # 제로daya 탐지
```

### 2.2 보고서 생성기
```
src/lib/report-generator.ts
├── VulnerabilityDetail interface   # 상세 취약점 정보
├── ExecutiveSummary                # 요약 정보
├── ComprehensiveReport            # 종합 보고서
├── ComplianceDashboard            # 컴플라이언스 대시보드
├── ISMS_CONTROLS (114항목)         # ISMS-P 매핑
├── ISO27001_CONTROLS (114항목)    # ISO 27001 매핑
└── generateComprehensiveReport()  # 보고서 생성 함수
```

### 2.3 API
```
src/app/api/diagnose/route.ts
├── 자산/OS 유형별 전문 파서 호출
├── 제로daya 취약점 탐지
└── 종합 보고서 생성 및 반환
```

---

## 3. 진단 결과 구조

### 3.1 종합 보고서 (JSON)
```json
{
  "metadata": {
    "reportId": "uuid",
    "generatedAt": "2026-05-14T...",
    "scanDuration": "150ms",
    "assetType": "SERVER_UNIX",
    "osType": "RHEL",
    "totalChecks": 25,
    "toolVersion": "CERTLAB AI v1.2.0"
  },
  "executiveSummary": {
    "totalVulns": 8,
    "critical": 2,
    "high": 3,
    "medium": 2,
    "low": 1,
    "complianceScore": 72,
    "riskLevel": "HIGH",
    "topRisk": "root 계정 원격 접속 허용"
  },
  "vulnerabilities": [
    {
      "id": "AUTH-001",
      "category": "인증보안",
      "severity": "CRITICAL",
      "title": "root 계정 원격 접속 허용",
      "description": "sshd_config에서...",
      "impact": "공격자가 루트 계정으로...",
      "evidence": "PermitRootLogin yes",
      "remediation": {
        "priority": "P1",
        "action": "PermitRootLogin을 no로 변경",
        "steps": ["1. vi /etc/ssh/sshd_config", ...],
        "estimatedTime": "30분",
        "references": ["CIS Linux Benchmark 5.2.10", ...]
      },
      "complianceMapping": {
        "ismsP": ["A.9.4.1", "A.9.4.2"],
        "iso27001": ["A.9.4.2", "A.9.4.3"]
      },
      "cvssScore": 9.5
    }
  ],
  "recommendations": [
    {
      "priority": "긴급",
      "category": "Critical 취약점",
      "action": "2건의 CRITICAL 취약점을 즉시 조치하세요.",
      "impact": "보안 사고 발생 시 데이터 유출 위험"
    }
  ],
  "complianceDashboard": {
    "overallScore": 72,
    "ismsP": { "score": 68, "totalControls": 114, ... },
    "iso27001": { "score": 70, "totalControls": 114, ... },
    "byCategory": [...]
  }
}
```

### 3.2 UI 표시
1. **요약 카드** - CRITICAL/HIGH/MEDIUM/LOW 수, 준수율, 위험도
2. **권고사항** - 우선순위별 조치 제안
3. **취약점 상세** - 카테고리, 심각도, 설명, 영향, 증거, 조치 steps, 참조
4. **제로daya 취약점** - CVE ID, CVSS 점수, 탐지 패턴
5. **컴플라이언스** - ISMS-P/ISO 27001 준수 현황

---

## 4. 검증 결과

- ✅ npm run build 성공 (Route 24개)
- ✅ E2E 테스트 6/6 통과

---

## 5. 다음 단계 (v1.3)

1. **Windows 파서 25+ 체크 항목 확장**
2. **PDF 보고서 템플릿 개선** - 상세 분석 포함
3. **대시보드 차트/그래프** - 취약점 추이 시각화

---

**코서트 부장의 충성! 🫡**  
*"대표님, 전문 보안 담당자 수준의 서비스를 완성했습니다!"*
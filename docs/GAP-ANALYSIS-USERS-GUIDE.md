# 📋 ISMS-P Gap Analysis - 사용자 가이드

## 🎯 기능 개요

**ISMS-P Gap Analysis** 는 ISO/IEC 27001 및 KISA ISMS-P 인증 기준에 따라 조직의 보안 운영 현황을 분석하고,  
정량적 위험 평가를 통해 개선 계획을 자동으로 생성하는 **자동화 분석 도구**입니다.

---

## 🚀 사용 방법

### Step 1: Gap Analysis 실행

1. **Gap Analysis 페이지 접속**
   ```
   http://localhost:3000/gap-analysis
   ```

2. **분석 범위 설정**
   - 관리체계 (A) / 보호대책 (B) / 개인정보처리 (C) 중 선택

3. **통제 항목 현황 입력**
   | 옵션 | 설명 |
   |------|------|
   | **Y (준수)** | 해당 통제 항목을 준수하고 있음 |
   | **N (비준수)** | Gap 항목으로 분석됨 |
   | **NA (적용 불가)** | 해당 통제 항목이 적용되지 않음 |

4. **Gap Analysis 실행**
   - Gap 항목이 적어도 실행 버튼 클릭
   - Step 1~4 자동 분석 후 결과 화면으로 이동

---

## 📊 분석 프로세스 (Step-by-Step)

### Step 1: 현황 및 흐름 분석

```
┌─────────────────────────────────────┐
│  정보서비스 흐름도 (Mermaid)        │
│ ┌───────────┬───────────┬─────────┐ │
│ │ A.5.1 경영진 참여      │       │ │
│ ├───────────┼───────────┼─────────┤ │
│ │ A.6.1 접근 통제        │       │ │
│ └───────────┴───────────┴─────────┘ │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  개인정보 처리 흐름도 (Mermaid)     │
│ ┌─────────────────────────────────┐ │
│ │ C.1.1 수집 → C.1.2 보유 →       │ │
│ │    C.1.3 이용 → C.1.4 제공      │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  자산 인벤토리 추출                 │
│ • 정보보호 정책                     │
│ • 접근 통제 시스템                  │
│ • 로그 관리 시스템                  │
└─────────────────────────────────────┘
```

### Step 2: 인증 기준 대비 진단

| 평가 | 설명 |
|------|------|
| **Compliant** | 해당 통제 항목을 준수하고 있음 |
| **Partial** | 부분적으로 준수 (증적자료 부족) |
| **Non-Compliant** | Gap 항목으로 분석됨 |
| **N/A** | 해당 통제 항목이 적용되지 않음 |

---

### Step 3: 위험 평가

```
Risk = Likelihood × Impact

Likelihood 점수 매핑:
  상 = 3, 중 = 2, 하 = 1

Impact 점수 매핑:
  큰 영향 = 4, 중간 영향 = 3, 작은 영향 = 2

위험 카테고리 분류:
  CRITICAL: Risk Score ≥ 12 (상 × 큰 영향)
  HIGH:     7 ≤ Risk Score < 12
  MEDIUM:   4 ≤ Risk Score < 7
  LOW:      Risk Score < 4
```

### Step 4: 개선 계획 수립

| 위험 카테고리 | 담당자 | 기한 | 우선순위 |
|--------------|--------|------|----------|
| CRITICAL | CEO | 1 개월 내 | 1 (최우선) |
| HIGH | IT부서장 | 2 개월 내 | 2 (중요) |
| MEDIUM | 보안관리자 | 3 개월 내 | 3 (보통) |
| LOW | 담당자 | 6 개월 내 | 4 (일반) |

---

## 📄 보고서 다운로드

### PDF 형식: `gap-analysis-report-{reportId}.pdf`

**보고서 구성:**
1. **표지**: 보고서 제목, 연도, 생성일
2. **관리자 요약**: 전체 분석 항목별 준수 현황
3. **Step 1**: 흐름도 및 자산 인벤토리
4. **Step 2**: 진단 결과 (Compliance Matrix)
5. **Step 3**: 위험 평가 결과 (위험 분포도)
6. **Step 4**: 개선 계획 (Action Plan)

---

## 🔧 API 엔드포인트

### Gap Analysis 실행

```bash
POST /api/v1/gap-analysis/diagnose
Content-Type: application/json

{
  "userId": "user-123",
  "year": 2026,
  "controlArea": "관리체계"
}
```

**Response:**
```json
{
  "success": true,
  "reportId": "uuid-here",
  "summary": {
    "compliantCount": 15,
    "nonCompliantCount": 3,
    "totalGapCount": 3,
    "totalActions": 3
  }
}
```

### Gap Analysis 결과 조회

```bash
GET /api/v1/gap-analysis/reports/{reportId}
```

### PDF 다운로드

```bash
POST /api/v1/gap-analysis/reports/{reportId}/pdf
```

---

## 💡 사용 팁

### 1. Gap 항목 최소화하기

- ✅ **증적자료 기록**: 증적자료가 있으면 Partial로 평가 가능
- ✅ **운영 현황 상세 설명**: 비준수 사유를 명확히 입력

### 2. 위험 점수 낮추기

```
Risk Score = Likelihood × Impact

↓ ↓
상 × 큰 영향 = 12 (CRITICAL)
중 × 중간 영향 = 6 (MEDIUM)
하 × 작은 영향 = 2 (LOW)
```

### 3. 개선 계획 관리

- Action Plan 테이블에서 진행 상황 추적
- 기한 알림 기능 추가 가능
- 증적자료 업로드 연동

---

## 📞 지원 및 문의

**개발 부장팀:** kocert@audit2microsaas.com  
**GitHub:** https://github.com/anomalyco/opencode

---

## 🎯 다음 단계

### Phase 1: 개선 계획 (추천) ✅
- 증적자료 업로드 기능 구현
- Action Plan 진행 상태 관리
- 담당자 알림 시스템

### Phase 2: 대시보드 추가
- 실시간 Gap 현황 차트 (Recharts)
- 위험 분포도 시각화
- 미해결 조치 항목 모니터링

### Phase 3: 인증 기능 강화
- 관리자/운영자/검토자 역할 기반 접근 제어
- 보고서 승인/반려 workflow
- 감사 로그 기록

---

**🎉 ISMS-P Gap Analysis - 자동화된 보안 분석이 시작되었습니다!** 🚀

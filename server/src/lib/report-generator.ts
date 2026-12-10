// ============================================================
// 취약점 진단 결과(평가) 보고서 생성을 위한 통합 서비스 레이어
//
// 이 서비스는 다음 기능을 제공합니다:
// 1. 자산 유형별 진단 결과 집계 및 보안 점수(준수율) 계산
// 2. 취약점 분포도 분석 (치명/높음/보통/낮음)
// 3. 우선 조치 권고사항 생성 (취약 항목 위험도 순 정렬)
// 4. ISMS-P 통제항목 매핑 (진단 수행된 항목만 필터링)
//
// 모든 함수는 독립적으로 사용 가능하며, generateUnifiedReport()를
// 통해 전체 보고서를 한 번에 생성할 수 있습니다.
// ============================================================

import { prisma } from './prisma.js';

// ============================================================
// 타입 정의
// ============================================================

/** 진단 항목 결과 인터페이스 */
export interface CheckItemResult {
  id: string;
  code: string;           // 항목 코드 (e.g., "U-01", "DB-01")
  category: string;       // 카테고리명 (예: "계정관리", "패치관리")
  checkName: string;      // 점검 항목명
  checkStandard?: string; // 점검 기준 설명
  severity: string;       // 심각도 (critical/high/medium/low)
  importance: string;     // 중요도 (상/중/하)
  result: 'PASS' | 'FAIL' | 'NA';  // 진단 결과
  score: number;          // 항목별 획득 점수
  maxScore: number;       // 항목별 최대 점수
  remediation?: string;   // 조치 방법
}

/** ISMS-P 통제항목 매핑 인터페이스 (진단된 항목만 포함) */
export interface ISMSControlMapping {
  controlId: string;      // ISMS-P 통제 코드 (예: "ACC-01", "CRY-01")
  domain: string;         // 통제 도메인 (예: "정보보호정책", "접근통제")
  area: string;           // 통제 영역
  title: string;          // 통제항목명
  checkItemCode: string;  // 매핑된 점검 항목 코드
  checkItemName: string;  // 매핑된 점검 항목명
  result: string;         // 진단 결과 (양호/취약/N/A)
  impactLevel: string;    // 영향도 (High/Medium/Low)
}

/** 우선 조치 권고사항 인터페이스 */
export interface RemediationRecommendation {
  priority: number;       // 우선순위 (1부터 시작, 위험도 높은 순)
  checkItemCode: string;  // 점검 항목 코드
  checkItemName: string;  // 점검 항목명
  severity: string;       // 심각도 (critical/high/medium/low)
  category: string;       // 카테고리
  description: string;    // 취약점 설명
  remediation: string;    // 조치 방법
  impact: string;         // 영향도 설명
}

/** 통합 보고서 인터페이스 - 모든 진단 결과를 포함 */
export interface UnifiedReport {
  reportId: string;
  title: string;
  targetName: string;           // 진단 대상명 (자산명)
  assetType: string;            // 자산 유형 (SERVER/DB/WEB/NETWORK/CLOUD/ENDPOINT)
  assetAddress: string;         // 자산 주소/IP
  diagnosisDate: string;        // 진단 일시 (ISO string)
  // 보안 점수 관련
  score: number;                // 종합 보안 점수 (0-100)
  complianceRate: number;       // 준수율 (%)
  maxScore: number;             // 최대 가능 점수
  earnedScore: number;          // 획득 점수
  // 취약점 분포
  totalItems: number;
  passedItems: number;
  failedItems: number;
  naItems: number;
  severityCounts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  // 상세 결과 목록
  checkResults: CheckItemResult[];
  // ISMS-P 통제항목 매핑 (진단된 항목만)
  ismsMappings: ISMSControlMapping[];
  // 우선 조치 권고사항 (취약 항목 위험도 순)
  remediationList: RemediationRecommendation[];
  // 생성 일시
  generatedAt: string;
}

// ============================================================
// 중요도별 가중치 매핑
// 상=3점, 중=2점, 하=1점
// ============================================================
const IMPORTANCE_WEIGHTS: Record<string, number> = {
  '상': 3,
  '중': 2,
  '하': 1,
};

/** 중요도 레이블 매핑 (영문 severity → 한글 중요도) */
const SEVERITY_TO_IMPORTANCE: Record<string, string> = {
  'critical': '상',
  'high': '상',
  'medium': '중',
  'low': '하',
};

// ============================================================
// 함수 구현
// ============================================================

/**
 * 보안 준수율(점수) 계산 함수
 * 
 * 각 항목의 중요도를 가중치로 사용하여 가중 평균 기반 점수를 산출합니다.
 * - 중요도 상(3점), 중(2점), 하(1점)
 * - PASS = 가중치만큼 점수 획득
 * - FAIL = 0점
 * - NA = 계산에서 제외 (분모/분자 모두 제외)
 * 
 * @param checkItems - 진단 결과 항목 배열
 * @returns { score, complianceRate, maxScore, earnedScore }
 */
export function calculateComplianceScore(checkItems: CheckItemResult[]): {
  score: number;
  complianceRate: number;
  maxScore: number;
  earnedScore: number;
} {
  // N/A 항목을 제외한 점수 합계 계산
  let maxScore = 0;     // N/A 제외 총 가중치 합계
  let earnedScore = 0;  // PASS 항목의 가중치 합계

  for (const item of checkItems) {
    if (item.result === 'NA') continue; // N/A는 계산에서 제외

    // 항목별 중요도에 따른 가중치 적용
    const weight = item.maxScore > 0 ? item.maxScore : (IMPORTANCE_WEIGHTS[item.importance] || 1);
    maxScore += weight;

    if (item.result === 'PASS') {
      earnedScore += weight;
    }
    // FAIL인 경우 earnedScore 증가 없음 (0점)
  }

  // 준수율(%) = (획득점수 / 최대가능점수) × 100
  // 보안 점수 = 준수율 (소수점 첫째자리까지 표시)
  const complianceRate = maxScore > 0 ? Math.round((earnedScore / maxScore) * 1000) / 10 : 0;
  const score = complianceRate;

  return { score, complianceRate, maxScore, earnedScore };
}

/**
 * 취약점 분포도 계산 함수
 * 
 * 전체 항목 중 PASS/FAIL/NA 개수와 심각도별 취약점 개수를 계산합니다.
 * 
 * @param checkItems - 진단 결과 항목 배열
 * @returns { totalItems, passedItems, failedItems, naItems, severityCounts }
 */
export function calculateSeverityCounts(checkItems: CheckItemResult[]): {
  totalItems: number;
  passedItems: number;
  failedItems: number;
  naItems: number;
  severityCounts: { critical: number; high: number; medium: number; low: number };
} {
  let passedItems = 0;
  let failedItems = 0;
  let naItems = 0;
  const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };

  for (const item of checkItems) {
    if (item.result === 'PASS') {
      passedItems++;
    } else if (item.result === 'FAIL') {
      failedItems++;
      // FAIL 항목에 대해서만 심각도 집계
      const sev = item.severity?.toLowerCase() || 'low';
      if (sev === 'critical') severityCounts.critical++;
      else if (sev === 'high') severityCounts.high++;
      else if (sev === 'medium') severityCounts.medium++;
      else severityCounts.low++;
    } else if (item.result === 'NA') {
      naItems++;
    }
  }

  return {
    totalItems: checkItems.length,
    passedItems,
    failedItems,
    naItems,
    severityCounts,
  };
}

/**
 * 우선 조치 권고사항 생성 함수
 * 
 * FAIL(취약) 항목만 추출하여 심각도 순으로 정렬하고
 * 각 항목에 우선순위와 영향도 설명을 추가합니다.
 * 
 * @param checkItems - 전체 진단 결과 항목 배열
 * @returns 정렬된 우선 조치 권고사항 배열
 */
export function generateRemediationList(checkItems: CheckItemResult[]): RemediationRecommendation[] {
  // 1. FAIL 항목만 필터링
  const failedItems = checkItems.filter(item => item.result === 'FAIL');

  // 2. 심각도 순서 정의 (치명 > 높음 > 보통 > 낮음)
  const severityOrder: Record<string, number> = {
    'critical': 0,
    'high': 1,
    'medium': 2,
    'low': 3,
  };

  // 3. 심각도 순으로 정렬
  failedItems.sort((a, b) => {
    const orderA = severityOrder[a.severity?.toLowerCase()] ?? 99;
    const orderB = severityOrder[b.severity?.toLowerCase()] ?? 99;
    return orderA - orderB;
  });

  // 4. 각 항목별 영향도 설명 및 우선순위 부여
  const impactDescriptions: Record<string, string> = {
    'critical': '치명적 - 공격자가 해당 취약점을 이용할 경우 시스템 전체가 장악될 수 있습니다. 지체 없는 조치가 필요합니다.',
    'high': '높음 - 주요 데이터 유출 또는 서비스 중단이 발생할 수 있습니다. 신속한 조치가 필요합니다.',
    'medium': '보통 - 제한적인 영향을 미칠 수 있으나, 다른 취약점과 연계될 경우 위험이 증가할 수 있습니다.',
    'low': '낮음 - 직접적인 위험은 낮지만, 장기적으로 방치할 경우 보안 수준이 저하될 수 있습니다.',
  };

  return failedItems.map((item, index) => ({
    priority: index + 1,
    checkItemCode: item.code,
    checkItemName: item.checkName,
    severity: item.severity,
    category: item.category,
    description: item.checkStandard || `${item.checkName} 항목이 취약 상태입니다.`,
    remediation: item.remediation || '해당 항목에 대한 조치 방법을 확인하세요.',
    impact: impactDescriptions[item.severity?.toLowerCase()] || '보안 위험이 존재합니다.',
  }));
}

/**
 * ISMS-P 통제항목 매핑 함수
 * 
 * 진단이 수행된 항목 중 ISMS-P 통제항목과 매핑되는 것만 필터링하여 반환합니다.
 * 전체 ISMS-P 통제항목을 나열하지 않고, 실제 진단 결과와 연관된 항목만 제공합니다.
 * 
 * @param checkResults - 진단 결과 항목 배열 (항목 코드 포함)
 * @returns ISMS-P 매핑 정보 배열
 */
export async function mapISMSControls(checkResults: CheckItemResult[]): Promise<ISMSControlMapping[]> {
  try {
    // 1. 모든 VulnISMSMapping 조회
    const vulnMappings = await prisma.vulnISMSMapping.findMany({
      select: {
        checkId: true,
        controlId: true,
        impactLevel: true,
      },
    });

    // checkId 기준 매핑 인덱스 생성
    const mappingByCheckId = new Map<string, Array<{ controlId: string; impactLevel: string }>>();
    for (const mapping of vulnMappings) {
      if (!mappingByCheckId.has(mapping.checkId)) {
        mappingByCheckId.set(mapping.checkId, []);
      }
      mappingByCheckId.get(mapping.checkId)!.push({
        controlId: mapping.controlId,
        impactLevel: mapping.impactLevel,
      });
    }

    // 2. 진단 결과 항목과 매핑
    const mappings: ISMSControlMapping[] = [];
    const processedControlIds = new Set<string>();

    for (const result of checkResults) {
      const matchedMappings = mappingByCheckId.get(result.code) || [];
      
      for (const matched of matchedMappings) {
        if (processedControlIds.has(matched.controlId)) continue; // 중복 제거
        processedControlIds.add(matched.controlId);
        
        // ISMSControl 정보 조회
        const control = await prisma.iSMSControl.findUnique({
          where: { code: matched.controlId },
          select: { domain: true, area: true, title: true },
        });

        if (control) {
          mappings.push({
            controlId: matched.controlId,
            domain: control.domain,
            area: control.area,
            title: control.title,
            checkItemCode: result.code,
            checkItemName: result.checkName,
            result: result.result === 'PASS' ? '양호' : result.result === 'FAIL' ? '취약' : 'N/A',
            impactLevel: matched.impactLevel,
          });
        }
      }
    }

    return mappings;
  } catch (error) {
    console.error('[ISMS Mapping Error]:', error);
    return []; // 오류 발생 시 빈 배열 반환 (치명적이지 않음)
  }
}

/**
 * 통합 보고서 생성 메인 함수
 * 
 * 진단 결과 항목을 입력받아 보안 점수, 취약점 분포, 조치 권고사항,
 * ISMS-P 매핑이 포함된 통합 보고서를 생성합니다.
 * 
 * @param params.diagnosticId - 진단 ID (선택, DB에서 결과 로드)
 * @param params.scanUploadId - 스캔 업로드 ID (선택)
 * @param params.targetName - 진단 대상명
 * @param params.assetType - 자산 유형
 * @param params.assetAddress - 자산 주소
 * @param params.checkResults - 직접 제공하는 진단 결과 (선택)
 * @returns 통합 보고서 객체
 */
export async function generateUnifiedReport(params: {
  diagnosticId?: string;
  scanUploadId?: string;
  targetName?: string;
  assetType?: string;
  assetAddress?: string;
  checkResults?: CheckItemResult[];
}): Promise<UnifiedReport> {
  const {
    diagnosticId,
    scanUploadId,
    targetName = 'Unknown',
    assetType = 'SERVER',
    assetAddress = '',
    checkResults: providedResults,
  } = params;

  let checkResults: CheckItemResult[] = providedResults || [];

  // diagnosticId가 제공되면 DB에서 진단 데이터 로드
  if (diagnosticId && checkResults.length === 0) {
    try {
      const diagnostic = await prisma.diagnostic.findUnique({
        where: { id: diagnosticId },
        include: {
          asset: { select: { name: true, type: true, address: true } },
        },
      });

      if (diagnostic) {
        const vulnerabilities = diagnostic.vulnerabilities 
          ? JSON.parse(diagnostic.vulnerabilities) as Array<Record<string, unknown>>
          : [];

        checkResults = vulnerabilities.map((v, idx) => {
          const severity = (v.severity as string) || 'medium';
          const isPass = (v.status as string) === 'PASS' || (v.result as string) === '양호';
          return {
            id: `vuln-${idx}`,
            code: (v.code as string) || `V-${String(idx + 1).padStart(2, '0')}`,
            category: v.category as string || '취약점',
            checkName: v.title as string || '미분류 취약점',
            checkStandard: v.description as string || '',
            severity,
            importance: SEVERITY_TO_IMPORTANCE[severity.toLowerCase()] || '중',
            result: isPass ? ('PASS' as const) : ('FAIL' as const),
            score: isPass ? (IMPORTANCE_WEIGHTS[SEVERITY_TO_IMPORTANCE[severity.toLowerCase()]] || 2) : 0,
            maxScore: IMPORTANCE_WEIGHTS[SEVERITY_TO_IMPORTANCE[severity.toLowerCase()]] || 2,
            remediation: v.recommendation as string || '',
          };
        });
      }
    } catch (error) {
      console.error('[Report Generator] Failed to load diagnostic:', error);
    }
  }

  // scanUploadId가 제공되면 DB에서 로드
  if (scanUploadId && checkResults.length === 0) {
    try {
      const upload = await prisma.scanUpload.findUnique({
        where: { id: scanUploadId },
      });

      if (upload) {
        const findings = upload.findings 
          ? JSON.parse(upload.findings) as Array<Record<string, unknown>>
          : [];

        checkResults = findings.map((f, idx) => {
          const severity = (f.severity as string) || 'medium';
          const isPass = (f.status as string) === 'PASS' || (f.result as string) === '양호';
          return {
            id: `finding-${idx}`,
            code: f.code as string || `F-${String(idx + 1).padStart(2, '0')}`,
            category: f.category as string || '취약점',
            checkName: f.title as string || '미분류 취약점',
            checkStandard: f.description as string || '',
            severity,
            importance: SEVERITY_TO_IMPORTANCE[severity.toLowerCase()] || '중',
            result: isPass ? ('PASS' as const) : ('FAIL' as const),
            score: isPass ? (IMPORTANCE_WEIGHTS[SEVERITY_TO_IMPORTANCE[severity.toLowerCase()]] || 2) : 0,
            maxScore: IMPORTANCE_WEIGHTS[SEVERITY_TO_IMPORTANCE[severity.toLowerCase()]] || 2,
            remediation: f.recommendation as string || '',
          };
        });
      }
    } catch (error) {
      console.error('[Report Generator] Failed to load scan upload:', error);
    }
  }

  // 보안 점수 계산
  const { score, complianceRate, maxScore, earnedScore } = calculateComplianceScore(checkResults);

  // 취약점 분포 계산
  const {
    totalItems, passedItems, failedItems, naItems, severityCounts,
  } = calculateSeverityCounts(checkResults);

  // 우선 조치 권고사항 생성
  const remediationList = generateRemediationList(checkResults);

  // ISMS-P 통제항목 매핑 생성
  const ismsMappings = await mapISMSControls(checkResults);

  // 보고서 ID 생성 (timestamp 기반)
  const reportId = `report-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  return {
    reportId,
    title: `${targetName} 보안 취약점 진단 결과 보고서`,
    targetName,
    assetType,
    assetAddress,
    diagnosisDate: new Date().toISOString(),
    score,
    complianceRate,
    maxScore,
    earnedScore,
    totalItems,
    passedItems,
    failedItems,
    naItems,
    severityCounts,
    checkResults,
    ismsMappings,
    remediationList,
    generatedAt: new Date().toISOString(),
  };
}

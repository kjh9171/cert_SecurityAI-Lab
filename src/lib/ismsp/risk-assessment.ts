/**
 * ISMS-P Gap Analysis Engine - Core Logic Implementation
 */

import { Likelihood, Impact, RiskCategory } from './types';

// Step 3: 위험 평가 로직
export function calculateLikelihood(currentStatus: string): Likelihood {
  if (currentStatus === 'N') return '상';
  if (currentStatus === 'NA') return '중';
  return '하';
}

export function calculateImpact(assessment: string): Impact {
  if (assessment === 'Non-Compliant') return '큰 영향';
  if (assessment === 'Partial') return '중간 영향';
  return '작은 영향';
}

// Likelihood 점수 매핑: 상=3, 중=2, 하=1
export function scoreFromLikelihood(likelihood: Likelihood): number {
  const map: Record<Likelihood, number> = { '상': 3, '중': 2, '하': 1 };
  return map[likelihood];
}

// Impact 점수 매핑: 큰 영향=4, 중간 영향=3, 작은 영향=2
export function scoreFromImpact(impact: Impact): number {
  const map: Record<Impact, number> = { '큰 영향': 4, '중간 영향': 3, '작은 영향': 2 };
  return map[impact];
}

/**
 * 위험 카테고리 분류
 * CRITICAL: 12-15 점, HIGH: 7-11 점, MEDIUM: 4-6 점, LOW: 1-3 점
 */
export function getCategoryFromRiskScore(score: number): RiskCategory {
  if (score >= 12) return 'CRITICAL';
  if (score >= 7) return 'HIGH';
  if (score >= 4) return 'MEDIUM';
  return 'LOW';
}

/**
 * 개선 조치 카테고리 매핑
 */
export function getMitigationCategory(controlItem: string): MitigationCategory {
  const item = controlItem.toLowerCase();
  
  if (item.includes('정책') || item.includes('guideline')) return '정책개정';
  if (item.includes('시스템') || item.includes('장치') || item.includes('monitoring')) return '기술도입';
  if (item.includes('절차') || item.includes('프로세스') || item.includes('workflow')) return '프로세스개선';
  if (item.includes('교육') || item.includes('training')) return '교육훈련';
  
  return '정책개정'; // 기본값
}

/**
 * Mitigation 카테고리 → Action Type 매핑
 */
export function mapMitigationToType(mitigation: MitigationCategory): ActionType {
  const map: Record<MitigationCategory, ActionType> = {
    '정책개정': '정책개정',
    '기술도입': '보안장치설치',
    '프로세스개선': '절차문서작성',
    '교육훈련': '직원교육'
  };
  return map[mitigation];
}

/**
 * 위험 카테고리 → 우선순위 매핑
 */
export function getPriorityFromCategory(category: RiskCategory): number {
  const map: Record<RiskCategory, number> = {
    'CRITICAL': 1, // 최우선
    'HIGH': 2,     // 중요
    'MEDIUM': 3,   // 보통
    'LOW': 4       // 일반
  };
  return map[category];
}

/**
 * 위험 카테고리 → 담당 부서 매핑
 */
export function getResponsibleDepartment(category: RiskCategory): string {
  const map: Record<RiskCategory, string> = {
    'CRITICAL': 'CEO',
    'HIGH': 'IT부서장',
    'MEDIUM': '보안관리자',
    'LOW': '담당자'
  };
  return map[category];
}

/**
 * 마감기한 계산 (카테고리별 기준)
 */
export function calculateDueDate(category: RiskCategory, daysToAdd: number): Date {
  const date = new Date();
  const monthMap = {
    'CRITICAL': 30,  // 1 개월 내
    'HIGH': 60,      // 2 개월 내
    'MEDIUM': 90,    // 3 개월 내
    'LOW': 180       // 6 개월 내
  };
  
  const monthsToAdd = monthMap[category] || 60;
  date.setMonth(date.getMonth() + Math.ceil(monthsToAdd / 30));
  date.setDate(date.getDate() + (monthsToAdd % 30));
  return date;
}

/**
 * 증적 자료 필요 항목 추출
 */
export function getEvidenceRequirements(assessment: GapItem | RiskAssessment): string[] {
  let items: string[] = [];
  
  if ('notes' in assessment && assessment.notes) {
    const note = assessment.notes.toLowerCase();
    if (note.includes('policy')) items.push('정책문서');
    if (note.includes('log') || note.includes('monitoring')) items.push('시스템 로그');
    if (note.includes('training') || note.includes('education')) items.push('교육기록');
    if (note.includes('procedure')) items.push('절차문서');
  }
  
  return items.length > 0 ? items : ['증적자료']; // 기본값
}

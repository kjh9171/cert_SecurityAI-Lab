/**
 * ISMS-P Gap Analysis Engine - Core Logic Implementation
 */

import { Likelihood, Impact, RiskCategory } from './types';

type MitigationCategory = '정책개정' | '기술도입' | '프로세스개선' | '교육훈련';
type ActionType = '정책개정' | '보안장치설치' | '프로세스개선' | '교육훈련';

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
  
  return '정책개정';
}

/**
 * Mitigation 카테고리 → Action Type 매핑
 */
export function mapMitigationToType(mitigation: MitigationCategory): ActionType {
  const map: Record<MitigationCategory, ActionType> = {
    '정책개정': '정책개정',
    '기술도입': '보안장치설치',
    '프로세스개선': '프로세스개선',
    '교육훈련': '교육훈련',
  };
  return map[mitigation];
}

/**
 * 우선순위 계산
 */
export function getPriorityFromCategory(category: string): number {
  switch (category) {
    case 'CRITICAL': return 1;
    case 'HIGH': return 2;
    case 'MEDIUM': return 3;
    case 'LOW': return 4;
    default: return 5;
  }
}

/**
 * 담당 부서 할당
 */
export function getResponsibleDepartment(category: string): string {
  switch (category) {
    case 'CRITICAL': return 'CISO';
    case 'HIGH': return '보안관리자';
    case 'MEDIUM': return '부서책임자';
    default: return '일반직원';
  }
}

/**
 * 기한 계산
 */
export function calculateDueDate(category: string): Date {
  const baseDate = new Date();
  switch (category) {
    case 'CRITICAL': baseDate.setDate(baseDate.getDate() + 7); break;
    case 'HIGH': baseDate.setDate(baseDate.getDate() + 14); break;
    case 'MEDIUM': baseDate.setDate(baseDate.getDate() + 30); break;
    default: baseDate.setDate(baseDate.getDate() + 60); break;
  }
  return baseDate;
}


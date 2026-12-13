/**
 * @jest-environment node
 */
// 위험·체크리스트·승인 이관 계획(순수 함수) 검증
import { planApprovalMigration, planChecklistMigration, planRiskMigration } from '../../server/src/lib/workspace-migration';

describe('위험 이관 계획', () => {
  it('클라이언트 스케일(1~5)을 서버 스케일(3~9)로 변환하고 DoR를 서버 산식으로 계산한다', () => {
    const plan = planRiskMigration({
      risks: [
        { id: 'risk_1', assetId: 'asset_1', title: '랜섬웨어로 인한 업무 중단', assetValue: 5, threatLikelihood: 4, vulnerabilityLevel: 5, treatmentPlan: '백업 수립', owner: '홍길동', status: 'IN_PROGRESS' },
        { title: '  ', assetValue: 3 },
      ],
    });
    expect(plan.risks).toHaveLength(1);
    expect(plan.skipped).toBe(1);
    const risk = plan.risks[0];
    expect(risk.assetValue).toBe(9);
    expect(risk.dor).toBe(180); // 9×4×5
    expect(risk.status).toBe('OPEN');
    expect(risk.treatment).toBeNull();
    expect(risk.note).toContain('담당자: 홍길동');
    expect(risk.assetSourceId).toBe('asset_1');
  });

  it('수용·완화 상태는 서버 상태와 처리전략으로 변환한다', () => {
    const plan = planRiskMigration({
      risks: [
        { title: 'a', assetValue: 1, threatLikelihood: 1, vulnerabilityLevel: 1, status: 'ACCEPTED' },
        { title: 'b', assetValue: 1, threatLikelihood: 1, vulnerabilityLevel: 1, status: 'MITIGATED' },
      ],
    });
    expect(plan.risks.map((r) => [r.status, r.treatment])).toEqual([
      ['ACCEPTED', 'ACCEPT'],
      ['MITIGATED', 'MITIGATE'],
    ]);
  });
});

describe('체크리스트 이관 계획', () => {
  it('controlNo를 서버 통제항목 ID로 변환하고 점수를 산정한다', () => {
    const plan = planChecklistMigration(
      {
        checklist: [
          { controlNo: '2.5.1', status: 'Y', evidenceMemo: '증적', soaJustification: '적용', actionPlan: '계획', owner: '김담당' },
          { controlNo: '9.9.9', status: 'N' },
          { controlNo: '1.1.1', status: 'X' },
        ],
      },
      { '2.5.1': 'ctrl_server_251' },
    );
    expect(plan.gaps).toHaveLength(1);
    expect(plan.gaps[0]).toMatchObject({
      complianceItemId: 'ctrl_server_251',
      status: 'Y',
      score: 100,
      evidenceRecords: '증적',
      managerName: '김담당',
    });
    expect(plan.skippedUnmapped).toBe(1);
    expect(plan.skipped).toBe(1);
  });
});

describe('승인 이관 계획', () => {
  it('유효한 승인만 계획에 포함하고 나머지는 건너뛴다', () => {
    const plan = planApprovalMigration({
      approvals: [
        {
          id: 'appr_1', kind: 'REPORT_PUBLISH', title: '2026 보고서 발행', description: 'd', assetId: 'asset_1', scanId: 'scan_1',
          status: 'APPROVED', requestedBy: 'a@x.com', requestedAt: '2026-01-02T00:00:00.000Z',
          decidedBy: 'b@x.com', decidedAt: '2026-01-03T00:00:00.000Z', decisionNote: '승인',
        },
        { kind: 'UNKNOWN', title: 'x', status: 'PENDING', requestedAt: '2026-01-02T00:00:00.000Z' },
        { kind: 'RE_DIAGNOSIS', title: 'y', status: 'PENDING', requestedAt: 'invalid' },
      ],
    });
    expect(plan.approvals).toHaveLength(1);
    expect(plan.skipped).toBe(2);
    expect(plan.approvals[0]).toMatchObject({
      kind: 'REPORT_PUBLISH',
      status: 'APPROVED',
      assetSourceId: 'asset_1',
      decisionNote: '승인',
    });
  });
});

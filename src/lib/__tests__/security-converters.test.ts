import {
  buildAssetIdMap,
  clientAssetValueToServer,
  clientChecklistToGapPayload,
  clientRiskToServer,
  readinessOf,
  serverAssetScore,
  serverAssetValueToClient,
  serverDor,
  serverGapToChecklistItem,
  serverRiskToClient,
  serverVulnerabilityToClient,
  toClientId,
  toServerId,
  type ConvertContext,
} from '@/lib/security-converters';
import { calculateAssetScore } from '@/lib/security-utils';
import type { IsmsChecklistItem, RiskItem } from '@/types/security';

const CTX: ConvertContext = { tenantId: 'tenant_u1', organizationId: 'org_u1' };

describe('ID 체계 변환', () => {
  it('서버 cuid ↔ 클라이언트 접두사 ID를 가역 변환한다', () => {
    expect(toClientId('abc123', 'risk')).toBe('risk_abc123');
    expect(toClientId('risk_abc123', 'risk')).toBe('risk_abc123');
    expect(toServerId('risk_abc123', 'risk')).toBe('abc123');
    expect(toServerId('abc123', 'risk')).toBe('abc123');
  });

  it('자산 맵은 클라이언트 ID가 있으면 유지하고 없으면 접두사를 붙인다', () => {
    const map = buildAssetIdMap([
      { serverId: 'cuid1', clientId: 'asset_uuid1' },
      { serverId: 'cuid2' },
    ]);
    expect(map.get('cuid1')).toBe('asset_uuid1');
    expect(map.get('cuid2')).toBe('asset_cuid2');
  });
});

describe('위험 산식 변환 (클라이언트 1~5 ↔ 서버 CIA 합계 3~9)', () => {
  it('자산가치 스케일을 선형 변환한다', () => {
    expect(serverAssetValueToClient(3)).toBe(2);
    expect(serverAssetValueToClient(9)).toBe(5);
    expect(clientAssetValueToServer(5)).toBe(9);
    expect(clientAssetValueToServer(1)).toBe(3);
  });

  it('서버 DoR 산식은 자산가치×가능성×심각도다', () => {
    expect(serverDor(9, 5, 5)).toBe(225);
    expect(serverDor(3, 1, 1)).toBe(3);
  });

  it('서버 행을 클라이언트로 변환하면 DoR를 클라이언트 엔진으로 재계산한다', () => {
    const client = serverRiskToClient(
      {
        id: 'r1',
        assetId: 'a1',
        title: '랜섬웨어',
        assetValue: 9,
        threatLikelihood: 4,
        vulnerabilitySeverity: 5,
        dor: 180,
        doa: 36,
        status: 'OPEN',
        note: '담당자: 홍길동\n백업 정책 수립',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      CTX,
    );
    expect(client.id).toBe('risk_r1');
    expect(client.assetId).toBe('asset_a1');
    expect(client.assetValue).toBe(5);
    expect(client.dor).toBe(100); // 5×4×5 (클라이언트 산식)
    expect(client.doaExceeded).toBe(true); // 서버 DoR 180 > DoA 36
    expect(client.owner).toBe('홍길동');
    expect(client.treatmentPlan).toBe('백업 정책 수립');
    expect(client.status).toBe('IDENTIFIED');
  });

  it('클라이언트 항목을 서버 페이로드로 변환하면 서버 산식 스케일이 된다', () => {
    const item: RiskItem = {
      id: 'risk_r1',
      tenantId: 'tenant_u1',
      organizationId: 'org_u1',
      assetId: 'asset_a1',
      title: '랜섬웨어',
      assetValue: 5,
      threatLikelihood: 4,
      vulnerabilityLevel: 5,
      dor: 100,
      doaExceeded: true,
      treatmentPlan: '백업 정책 수립',
      owner: '홍길동',
      status: 'ACCEPTED',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const payload = clientRiskToServer(item);
    expect(payload.assetValue).toBe(9);
    expect(payload.assetId).toBe('a1');
    expect(payload.status).toBe('ACCEPTED');
    expect(payload.treatment).toBe('ACCEPT');
    expect(payload.note).toContain('담당자: 홍길동');
    expect(serverDor(payload.assetValue, payload.threatLikelihood, payload.vulnerabilitySeverity)).toBe(180);
  });
});

describe('Gap/체크리스트 변환', () => {
  it('서버 Gap 행을 체크리스트 항목으로 변환한다 (id=complianceItemId)', () => {
    const item = serverGapToChecklistItem(
      {
        id: 'ctrl1',
        code: '2.5.1',
        ismsDomain: 'PROTECTION',
        title: '로그 기록',
        requirement: '로그를 기록하는가?',
        gap: { status: 'P', evidenceRecords: 'ev', assessment: 'soa', remediation: 'plan', managerName: '김담당', updatedAt: '2026-02-01T00:00:00.000Z' },
      },
      CTX,
    );
    expect(item.id).toBe('ctrl1');
    expect(item.controlNo).toBe('2.5.1');
    expect(item.domain).toBe('2.보호대책');
    expect(item.status).toBe('P');
    expect(item.evidenceMemo).toBe('ev');
    expect(item.owner).toBe('김담당');
    expect(item.assetIds).toEqual([]);
  });

  it('미평가 Gap은 클라이언트 기본값 N으로 변환한다', () => {
    const item = serverGapToChecklistItem({ id: 'ctrl2', code: '1.1.1', title: '경영진 참여', gap: null }, CTX);
    expect(item.status).toBe('N');
    expect(item.domain).toBe('2.보호대책');
  });

  it('클라이언트 체크리스트 항목을 Gap 페이로드로 변환한다', () => {
    const item: IsmsChecklistItem = {
      id: 'ctrl1',
      tenantId: 'tenant_u1',
      organizationId: 'org_u1',
      domain: '2.보호대책',
      controlNo: '2.5.1',
      title: '로그 기록',
      question: '로그를 기록하는가?',
      status: 'Y',
      evidenceMemo: 'ev',
      owner: '김담당',
      riskScore: 1,
      actionPlan: 'plan',
      soaJustification: 'soa',
      assetIds: [],
      updatedAt: '2026-02-01T00:00:00.000Z',
    };
    expect(clientChecklistToGapPayload(item)).toEqual({
      complianceItemId: 'ctrl1',
      status: 'Y',
      evidenceRecords: 'ev',
      assessment: 'soa',
      remediation: 'plan',
      managerName: '김담당',
    });
  });

  it('준비율은 서버 summary 산식과 동일하다', () => {
    const mk = (status: IsmsChecklistItem['status']): IsmsChecklistItem =>
      serverGapToChecklistItem({ id: `c-${status}`, gap: { status } }, CTX);
    // (Y 1 + P 0.5) / (전체 3 - NA 0) = 50%
    expect(readinessOf([mk('Y'), mk('P'), mk('N')])).toBe(50);
    expect(readinessOf([mk('NA'), mk('NA')])).toBe(0);
  });
});

describe('취약점 변환 및 자산 점수 산식', () => {
  it('서버 비율식 점수는 판정 가중치 합 대비 양호 비율이다', () => {
    const items = [
      { severity: 'CRITICAL' as const, status: 'VULNERABLE' },
      { severity: 'HIGH' as const, status: 'SAFE' },
    ];
    // 서버: 7 / (10+7) = 41% / 클라이언트 감점식: 100-20 = 80 (산식이 다름을 고정)
    expect(serverAssetScore(items)).toBe(41);
    expect(
      calculateAssetScore(
        items.map((item, i) => ({
          id: `v${i}`,
          tenantId: 't',
          organizationId: 'o',
          assetId: 'a',
          code: 'U-01',
          category: '',
          title: 't',
          severity: item.severity,
          status: item.status as 'SAFE' | 'VULNERABLE',
          kisaCriteria: '',
          evidence: '',
          remediationCmd: '',
          impact: '',
          detectedAt: '',
          resolvedAt: null,
          scanId: 's',
        })),
      ),
    ).toBe(80);
    expect(serverAssetScore([{ severity: 'LOW', status: 'MANUAL' }])).toBeNull();
  });

  it('서버 취약점 행을 클라이언트 항목으로 변환한다', () => {
    const item = serverVulnerabilityToClient(
      {
        id: 'v1',
        scanUploadId: 's1',
        title: '[U-05] SSH 원격 접속 허용',
        description: 'ev',
        recommendation: 'cmd',
        impact: 'imp',
        severity: 'high',
        assetName: '웹서버',
        remediationStatus: 'PENDING',
        createdAt: '2026-03-01T00:00:00.000Z',
      },
      { ...CTX, assetIdByName: new Map([['웹서버', 'asset_uuid9']]) },
    );
    expect(item.id).toBe('vuln_v1');
    expect(item.code).toBe('U-05');
    expect(item.title).toBe('SSH 원격 접속 허용');
    expect(item.severity).toBe('HIGH');
    expect(item.status).toBe('VULNERABLE');
    expect(item.assetId).toBe('asset_uuid9');
  });

  it('조치 완료 취약점은 SAFE로 변환한다', () => {
    const item = serverVulnerabilityToClient(
      { id: 'v2', title: '[U-01] 패스워드 정책', severity: 'CRITICAL', remediationStatus: 'COMPLETED' },
      CTX,
    );
    expect(item.status).toBe('SAFE');
    expect(item.code).toBe('U-01');
  });
});

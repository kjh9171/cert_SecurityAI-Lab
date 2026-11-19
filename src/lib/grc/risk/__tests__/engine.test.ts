import {
  ciaTotal,
  computeDoR,
  riskLevel,
  exceedsDoA,
  evaluateRisk,
  resolveAssetValue,
  residualDoR,
  DEFAULT_DOA,
} from '@/lib/grc/risk/engine';

describe('ciaTotal', () => {
  test('1-3 범위로 클램프하고 합산한다', () => {
    expect(ciaTotal({ confidentiality: 3, integrity: 2, availability: 1 }).total).toBe(6);
    expect(ciaTotal({ confidentiality: 99, integrity: 0, availability: NaN })).toEqual({
      confidentiality: 3,
      integrity: 1,
      availability: 1,
      total: 5,
    });
  });
});

describe('resolveAssetValue', () => {
  test('직접 지정값(3-9)을 우선 사용한다', () => {
    expect(resolveAssetValue({ assetValue: 7 })).toBe(7);
    expect(resolveAssetValue({ assetValue: 99 })).toBe(9);
    expect(resolveAssetValue({ assetValue: 1 })).toBe(3);
  });

  test('미지정 시 CIA 합계를 사용한다', () => {
    expect(resolveAssetValue({ confidentiality: 3, integrity: 3, availability: 3 })).toBe(9);
  });
});

describe('computeDoR', () => {
  test('DoR = assetValue × likelihood × severity', () => {
    expect(computeDoR({ assetValue: 9, threatLikelihood: 5, vulnerabilitySeverity: 5 })).toBe(225);
    expect(computeDoR({ confidentiality: 1, integrity: 1, availability: 1, threatLikelihood: 1, vulnerabilitySeverity: 1 })).toBe(3);
  });

  test('지표는 범위로 클램프된다', () => {
    expect(computeDoR({ assetValue: 9, threatLikelihood: 0, vulnerabilitySeverity: 99 })).toBe(9 * 1 * 5);
  });
});

describe('riskLevel / exceedsDoA', () => {
  test('DoA 대비 비율로 LOW/MEDIUM/HIGH/CRITICAL', () => {
    expect(riskLevel(18, 36)).toBe('LOW');
    expect(riskLevel(36, 36)).toBe('MEDIUM');
    expect(riskLevel(72, 36)).toBe('HIGH');
    expect(riskLevel(100, 36)).toBe('CRITICAL');
  });

  test('exceedsDoA', () => {
    expect(exceedsDoA(36, 36)).toBe(false);
    expect(exceedsDoA(37, 36)).toBe(true);
  });
});

describe('evaluateRisk', () => {
  test('DoA를 초과하면 treatmentHint=MITIGATE, exceedsDoA=true', () => {
    const r = evaluateRisk({ assetValue: 9, threatLikelihood: 4, vulnerabilitySeverity: 3, doa: 36 });
    expect(r.dor).toBe(108);
    expect(r.exceedsDoA).toBe(true);
    expect(r.level).toBe('CRITICAL');
    expect(r.treatmentHint).toBe('MITIGATE');
  });

  test('DoA 이내면 ACCEPT', () => {
    const r = evaluateRisk({ assetValue: 3, threatLikelihood: 1, vulnerabilitySeverity: 2, doa: 36 });
    expect(r.dor).toBe(6);
    expect(r.exceedsDoA).toBe(false);
    expect(r.treatmentHint).toBe('ACCEPT');
  });

  test('기본 DoA는 DEFAULT_DOA(36)', () => {
    expect(evaluateRisk({}).doa).toBe(DEFAULT_DOA);
  });
});

describe('residualDoR', () => {
  test('컨트롤 적용 후 잔여 심각도로 재계산', () => {
    expect(residualDoR(9, 4, 1)).toBe(36);
  });
});

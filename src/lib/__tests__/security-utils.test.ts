import {
  calculateAssetScore,
  calculateDor,
  calculateIsmsReadiness,
  escapeHtml,
  isValidHostname,
  isValidIpv4OrCidr,
  parseAssetCsv,
  validateAssetInput,
} from '../security-utils';
import type { IsmsChecklistItem, VulnerabilityItem } from '@/types/security';

function checklist(status: IsmsChecklistItem['status']): IsmsChecklistItem {
  return {
    id: `item-${status}`,
    tenantId: 'tenant-a',
    organizationId: 'org-a',
    domain: '1.관리체계',
    controlNo: '1.1.1',
    title: '테스트',
    question: '테스트 질문',
    status,
    evidenceMemo: '',
    owner: '',
    riskScore: 3,
    actionPlan: '',
    soaJustification: '',
    assetIds: [],
    updatedAt: new Date(0).toISOString(),
  };
}

function vulnerability(severity: VulnerabilityItem['severity'], status: VulnerabilityItem['status']): VulnerabilityItem {
  return {
    id: `${severity}-${status}`,
    tenantId: 'tenant-a',
    organizationId: 'org-a',
    assetId: 'asset-a',
    code: 'U-01',
    category: '계정관리',
    title: '테스트 취약점',
    severity,
    status,
    kisaCriteria: '',
    evidence: '',
    remediationCmd: '',
    impact: '',
    detectedAt: new Date(0).toISOString(),
    resolvedAt: null,
    scanId: 'scan-a',
  };
}

describe('security-utils', () => {
  describe('calculateIsmsReadiness', () => {
    it('returns 0 for an empty checklist', () => {
      expect(calculateIsmsReadiness([])).toBe(0);
    });

    it('returns 0 when every item is N/A (no NaN)', () => {
      const result = calculateIsmsReadiness([checklist('NA'), checklist('NA')]);
      expect(result).toBe(0);
      expect(Number.isNaN(result)).toBe(false);
    });

    it('counts partial implementation as half', () => {
      expect(calculateIsmsReadiness([checklist('Y'), checklist('P'), checklist('N'), checklist('NA')])).toBe(50);
    });
  });

  describe('calculateAssetScore', () => {
    it('penalizes only open vulnerabilities', () => {
      expect(calculateAssetScore([vulnerability('CRITICAL', 'VULNERABLE'), vulnerability('HIGH', 'SAFE')])).toBe(80);
      expect(calculateAssetScore([vulnerability('CRITICAL', 'VULNERABLE'), vulnerability('CRITICAL', 'VULNERABLE')])).toBe(60);
    });

    it('never goes below zero', () => {
      const items = Array.from({ length: 10 }, () => vulnerability('CRITICAL', 'VULNERABLE'));
      expect(calculateAssetScore(items)).toBe(0);
    });
  });

  describe('escapeHtml', () => {
    it('neutralizes script tags and quotes', () => {
      expect(escapeHtml('<script>alert("x")</script>')).toBe(
        '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
      );
    });
  });

  describe('asset validation', () => {
    it('accepts IPv4 and CIDR', () => {
      expect(isValidIpv4OrCidr('10.0.12.45')).toBe(true);
      expect(isValidIpv4OrCidr('10.0.12.0/24')).toBe(true);
      expect(isValidIpv4OrCidr('999.1.1.1')).toBe(false);
    });

    it('accepts DNS-style hostnames', () => {
      expect(isValidHostname('prod-web-01')).toBe(true);
      expect(isValidHostname('prod.example.com')).toBe(true);
      expect(isValidHostname('bad host')).toBe(false);
    });

    it('reports field errors', () => {
      const result = validateAssetInput({
        hostname: 'bad host',
        ip: 'nope',
        osType: 'Linux',
        environment: 'PRODUCTION',
        tags: [],
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(2);
    });
  });

  describe('parseAssetCsv', () => {
    it('parses header-based CSV and skips invalid rows', () => {
      const result = parseAssetCsv(
        'hostname,ip,os,environment,tags\nweb-01,10.0.0.1,Linux,PRODUCTION,web;nginx\nbad,nope,Windows,STAGING,x',
      );
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].hostname).toBe('web-01');
      expect(result.rows[0].tags).toEqual(['web', 'nginx']);
      expect(result.errors).toHaveLength(1);
    });

    it('handles empty input', () => {
      expect(parseAssetCsv('   ').errors).toHaveLength(1);
    });
  });

  describe('calculateDor', () => {
    it('multiplies the three 1-5 factors and clamps input', () => {
      expect(calculateDor(5, 4, 5)).toBe(100);
      expect(calculateDor(0, 9, 1)).toBe(5);
    });
  });
});

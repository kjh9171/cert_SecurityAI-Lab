import { Hono } from 'hono';
import { requireSession } from '../middleware/auth.js';

const NVD_API_BASE = 'https://services.nvd.nist.gov/rest/json/cves/2.0';

const cve = new Hono();

cve.use('*', requireSession);

cve.get('/search', async (c) => {
  const keyword = c.req.query('keyword') || '';
  const severity = c.req.query('severity') || '';
  const limit = parseInt(c.req.query('limit') || '50');

  try {
    const nvdParams = new URLSearchParams();
    if (keyword) nvdParams.append('keywordSearch', keyword);
    if (severity) nvdParams.append('cvssV3Severity', severity.toUpperCase());
    nvdParams.append('resultsPerPage', String(Math.min(limit, 200)));

    const apiKey = process.env.NVD_API_KEY;
    const headers: Record<string, string> = {};
    if (apiKey) headers['apiKey'] = apiKey;

    const res = await fetch(`${NVD_API_BASE}?${nvdParams}`, { headers });
    if (!res.ok) {
      return c.json({ cves: [], lastSync: null, error: 'NVD API 오류' });
    }

    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cves = (data.vulnerabilities || []).map((v: any) => {
      const item = v.cve;
      const cvssMetrics = item.metrics?.cvssMetricV31?.[0] || item.metrics?.cvssMetricV30?.[0];
      const cvssScore = cvssMetrics?.cvssData?.baseScore ?? null;
      const severityRating = cvssMetrics?.cvssData?.baseSeverity || 'UNKNOWN';
      const cwe = item.weaknesses?.[0]?.description?.[0]?.value || '';

      return {
        cveId: item.id,
        cweId: cwe,
        severity: severityRating,
        cvssScore,
        description: item.descriptions?.find((d: { lang?: string; value?: string }) => d.lang === 'ko')?.value ||
                     item.descriptions?.[0]?.value || '',
        publishedAt: item.published,
        fetchedAt: new Date().toISOString(),
      };
    });

    return c.json({
      cves,
      lastSync: new Date().toISOString(),
      totalResults: data.totalResults || 0,
    });
  } catch {
    return c.json({ cves: [], lastSync: null, error: 'NVD API 호출 실패' });
  }
});

export default cve;

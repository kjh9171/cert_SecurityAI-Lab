import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const NVD_API_BASE = 'https://services.nvd.nist.gov/rest/json/cves/2.0';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const keyword = searchParams.get('keyword') || '';
  const severity = searchParams.get('severity') || '';
  const limit = parseInt(searchParams.get('limit') || '50');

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
      return NextResponse.json({ cves: [], lastSync: null, error: 'NVD API 오류' });
    }

    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cves = (data.vulnerabilities || []).map((v: any) => {
      const cve = v.cve;
      const cvssMetrics = cve.metrics?.cvssMetricV31?.[0] || cve.metrics?.cvssMetricV30?.[0];
      const cvssScore = cvssMetrics?.cvssData?.baseScore ?? null;
      const severityRating = cvssMetrics?.cvssData?.baseSeverity || 'UNKNOWN';
      const cwe = cve.weaknesses?.[0]?.description?.[0]?.value || '';

      return {
        cveId: cve.id,
        cweId: cwe,
        severity: severityRating,
        cvssScore,
        description: cve.descriptions?.find((d: { lang?: string; value?: string }) => d.lang === 'ko')?.value ||
                     cve.descriptions?.[0]?.value || '',
        publishedAt: cve.published,
        fetchedAt: new Date().toISOString(),
      };
    });

    return NextResponse.json({
      cves,
      lastSync: new Date().toISOString(),
      totalResults: data.totalResults || 0,
    });
  } catch {
    return NextResponse.json({ cves: [], lastSync: null, error: 'NVD API 호출 실패' });
  }
}

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한 필요' }, { status: 403 });
  }

  try {
    const nvdParams = new URLSearchParams();
    nvdParams.append('resultsPerPage', '100');
    nvdParams.append('pubStartDate', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString());
    nvdParams.append('pubEndDate', new Date().toISOString());

    const apiKey = process.env.NVD_API_KEY;
    const headers: Record<string, string> = {};
    if (apiKey) headers['apiKey'] = apiKey;

    const res = await fetch(`${NVD_API_BASE}?${nvdParams}`, { headers });
    if (!res.ok) {
      return NextResponse.json({ synced: 0, error: 'NVD API 오류' }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json({
      synced: data.vulnerabilities?.length || 0,
      totalResults: data.totalResults || 0,
    });
  } catch {
    return NextResponse.json({ synced: 0, error: '동기화 실패' }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한 필요' }, { status: 403 });
  }

  // cve_cache 테이블이 Prisma에 없으므로 실제 삭제는 불가
  // 대신 응답만 반환
  return NextResponse.json({ deleted: 0, message: 'CVE 캐시 정리 기능은 DB 스키마 추가 후 활성화됩니다.' });
}

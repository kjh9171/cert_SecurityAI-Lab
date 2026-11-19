import { renderMetrics } from '@/lib/metrics';

export const dynamic = 'force-dynamic';

/**
 * GET /api/metrics — Prometheus scrape endpoint (집계 전용, 내부망 전용)
 *
 * 노출: Node.js 프로세스 메트릭 + GRC 기능 사용 카운터.
 * 주의: 사용자/테넌트 식별 정보는 포함하지 않는다. 외부에 직접 노출하지 말고
 *       docker 내부 네트워크의 Prometheus만 스크레이프하도록 할 것.
 */
export async function GET() {
  const { contentType, body } = await renderMetrics();
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Prometheus 메트릭 레지스트리 (Phase: 운영 모니터링)
 *
 * - 기본 Node.js 프로세스 메트릭 (메모리/CPU/이벤트루프)
 * - GRC 비즈니스 카운터: 증적 패키지 생성, 정책 생성, 위험평가 등록, 근거 판정
 * - 개인/테넌트 식별자는 라벨에 넣지 않는다 (집계 전용, /api/metrics는 내부망 전용)
 */

import { collectDefaultMetrics, Counter, Gauge, Registry } from 'prom-client';

const globalRegistry = globalThis as unknown as { __metricsRegistry?: Registry };

function createRegistry(): Registry {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry, prefix: 'nodejs_' });

  registry.registerMetric(new Gauge({
    name: 'process_uptime_seconds',
    help: 'Seconds since the process started',
    collect() {
      this.set(Math.round(process.uptime()));
    },
  }));

  return registry;
}

function metricsRegistry(): Registry {
  if (!globalRegistry.__metricsRegistry) {
    globalRegistry.__metricsRegistry = createRegistry();
  }
  return globalRegistry.__metricsRegistry;
}

/**
 * 동일 프로세스에서 모듈이 여러 번 평가되어도(개발 모드 핫 리로드, 라우트별 번들)
 * 같은 이름의 메트릭을 중복 등록하지 않는다.
 */
function counter(name: string, help: string): Counter {
  const registry = metricsRegistry();
  const existing = registry.getSingleMetric(name);
  if (existing) return existing as Counter;
  return new Counter({ name, help, registers: [registry] });
}

export const grcAuditPackagesTotal = counter(
  'grc_audit_packages_generated_total',
  'Total number of Enterprise audit evidence packages generated',
);

export const grcPolicyGenerationsTotal = counter(
  'grc_policy_generations_total',
  'Total number of AI policy drafts generated',
);

export const grcRiskItemsCreatedTotal = counter(
  'grc_risk_items_created_total',
  'Total number of risk assessment items created',
);

export const grcGroundedGapAnalysesTotal = counter(
  'grc_gap_grounded_analyses_total',
  'Total number of grounded (citation-enforced) GAP analyses executed',
);

export const grcScanUploadSuccessesTotal = counter(
  'grc_scan_upload_successes_total',
  'Total number of successful scan uploads processed',
);

export async function renderMetrics(): Promise<{ contentType: string; body: string }> {
  const registry = metricsRegistry();
  return {
    contentType: registry.contentType,
    body: await registry.metrics(),
  };
}

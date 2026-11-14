/**
 * USD→KRW 환율 헬퍼 (결제 금액 검증용)
 *
 * 순서: 1) env override  2) 오픈 환율 API (frankfurter → openexchangerate)  3) 폴백 상수
 * - 5초 타임아웃, API 실패 시 즉시 폴백 (응답 지연 없음)
 * - 최근 결제 검증 기준: 결제 시점에 조회한 환율을 PaymentOrder.krwAmount에 고정
 */

const FALLBACK_KRW_PER_USD = 1380; // 폴백 상수 (실시간 API 조회 실패 시 사용)

/** env 에서 환율 오버라이드 설정 가능 (ex: KRW_PER_USD=1380) */
function envRate(): number | null {
  const raw = process.env.KRW_PER_USD;
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function fetchFromFrankfurter(signal: AbortSignal): Promise<number | null> {
  // frankfurter.app = ECB(유럽중앙은행).daily 환율, key 불필요
  const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW', { signal });
  if (!res.ok) return null;
  const json = (await res.json()) as { rates?: { KRW?: number } };
  const rate = json.rates?.KRW;
  return typeof rate === 'number' && rate > 0 ? rate : null;
}

async function fetchFromOpenExchange(signal: AbortSignal): Promise<number | null> {
  // openexchangerate.org — 무료 tier는 app_id 필요 (선택)
  const res = await fetch('https://openexchangerate.org/api/latest.json?base=USD&symbols=KRW', { signal });
  if (!res.ok) return null;
  const json = (await res.json()) as { rates?: { KRW?: number } };
  const rate = json.rates?.KRW;
  return typeof rate === 'number' && rate > 0 ? rate : null;
}

/**
 * 현재 USD→KRW 환율을 반환한다.
 * - env override가 있으면 항상 우선 (결정적 검증, 테스트 환경에서 유용)
 * - API 조회에 5초 타임아웃, 실패 시 폴백 상수
 */
export async function getKrwPerUsd(): Promise<number> {
  const env = envRate();
  if (env) return env;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);
  try {
    const rate = await fetchFromFrankfurter(controller.signal);
    if (rate) return rate;
    return (await fetchFromOpenExchange(controller.signal)) ?? FALLBACK_KRW_PER_USD;
  } catch {
    return FALLBACK_KRW_PER_USD;
  } finally {
    clearTimeout(timer);
  }
}

/** USD 금액 → KRW 정수 환산 */
export function usdToKrw(amountUsd: number, krwPerUsd: number): number {
  return Math.round(amountUsd * krwPerUsd);
}

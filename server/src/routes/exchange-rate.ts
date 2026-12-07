import { Hono } from 'hono';

interface ExchangeRateResponse {
  rate: number;
  date: string;
  source: string;
}

const exchangeRate = new Hono();

exchangeRate.get('/', async (c) => {
  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW');
    if (!res.ok) throw new Error(`Frankfurter responded ${res.status}`);
    const data = await res.json();
    return c.json({
      rate: data.rates.KRW,
      date: data.date,
      source: '유럽중앙은행(ECB) 고시 환율 기준',
    } satisfies ExchangeRateResponse);
  } catch {
    try {
      // fallback: ExchangeRate-API (무료 티어, 월 1,500회)
      const fallbackRes = await fetch('https://open.er-api.com/v6/latest/USD');
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        if (fallbackData?.rates?.KRW) {
          return c.json({
            rate: fallbackData.rates.KRW,
            date: fallbackData.date,
            source: 'ExchangeRate-API (글로벌 시장 환율 기준)',
          } satisfies ExchangeRateResponse);
        }
      }
    } catch {
      // both APIs failed
    }
    // 최종 폴백: 마지막으로 알려진 환율
    return c.json({
      rate: 1380,
      date: new Date().toISOString().slice(0, 10),
      source: '기준 환율 (API 조회 실패 시 내부 보정값)',
    } satisfies ExchangeRateResponse);
  }
});

export default exchangeRate;

// 계좌이체 결제의 설정과 순수 계산: 계좌번호는 코드에 넣지 않고 환경 변수로만 주입한다

export type Env = Record<string, string | undefined>; // 테스트에서 환경을 바꿔 넣기 위한 타입
export const SUBSCRIPTION_DAYS = 30; // 1회 입금으로 이용하는 기간
export const BANK_PREFIX = 'BANK:'; // 기존 Subscription.paymentId에서 계좌이체를 구분하는 접두어

export function getBankConfig(env: Env = process.env) { // 계좌·가격 설정 읽기
  const priceKrw = Number(env.PLAN_PRO_PRICE_KRW); // 원화 판매가(운영자가 결정)
  const bank = env.BANK_TRANSFER_BANK?.trim() ?? ''; // 은행명
  const account = env.BANK_TRANSFER_ACCOUNT?.trim() ?? ''; // 입금 계좌번호
  const holder = env.BANK_TRANSFER_HOLDER?.trim() ?? ''; // 예금주
  const configured = Boolean(bank && account && holder && Number.isInteger(priceKrw) && priceKrw > 0); // 하나라도 없으면 신청을 받지 않는다
  return { configured, bank, account, holder, priceKrw: configured ? priceKrw : 0 }; // 설정 반환
} // 설정 끝

export function getPaymentMethods(env: Env = process.env): string[] { // 노출할 결제 수단 목록
  const list = (env.PAYMENT_METHODS ?? 'bank').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean); // 기본은 계좌이체만
  return list.filter((m) => m === 'bank' || m === 'paypal'); // 지원하는 값만 허용(PayPal은 향후 'bank,paypal'로 켠다)
} // 수단 끝

export function toUsd(sub: { amount: number | null; currency?: string | null; exchangeRate?: number | null }, fallbackUsd: number): number { // 매출 합산용 통화 통일
  if (typeof sub.amount !== 'number') return fallbackUsd; // 금액이 없으면 요금표 가격
  if (sub.currency !== 'KRW') return sub.amount; // 기존 USD 데이터는 그대로
  return sub.exchangeRate && sub.exchangeRate > 0 ? Math.round((sub.amount / sub.exchangeRate) * 100) / 100 : fallbackUsd; // 원화를 달러로 환산해 MRR 부풀림 방지
} // 환산 끝

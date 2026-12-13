// 계좌이체 결제 API: 신청 → 입금 → 관리자 확인 → 30일 이용
import { randomBytes } from 'node:crypto'; // 추측하기 어려운 신청번호
import { Hono } from 'hono'; // 라우터
import { z } from 'zod'; // 입력 검증
import { prisma } from '../lib/prisma.js'; // DB
import { requireSession } from '../middleware/auth.js'; // 로그인 필수
import { createNotification, notifyAdminUpgradeRequest } from '../lib/notifications.js'; // 사용자·관리자 알림
import { getKrwPerUsd } from '../lib/exchange-rate.js'; // 매출 환산용 환율
import { BANK_PREFIX, SUBSCRIPTION_DAYS, getBankConfig, getPaymentMethods } from '../lib/bank-transfer.js'; // 설정

const bankTransfer = new Hono(); // 라우터 생성
bankTransfer.use('*', requireSession); // 전체 인증

const requestSchema = z.object({ depositorName: z.string().trim().min(2).max(30), phone: z.string().trim().max(20).optional() }); // 입금자명은 대조에 필수
const approveSchema = z.object({ receivedAmount: z.number().int().positive() }); // 관리자가 통장에서 확인한 금액

bankTransfer.get('/info', (c) => { // 계좌 안내
  const config = getBankConfig(); // 현재 설정
  return c.json({ ...config, methods: getPaymentMethods(), days: SUBSCRIPTION_DAYS }); // 화면 구성 정보
}); // 안내 끝

bankTransfer.get('/requests', async (c) => { // 내 신청 내역
  const requests = await prisma.subscription.findMany({ where: { userId: c.get('user').id, paymentId: { startsWith: BANK_PREFIX } }, orderBy: { createdAt: 'desc' }, take: 20 }); // 계좌이체 건만
  return c.json({ requests }); // 목록 반환
}); // 내역 끝

bankTransfer.post('/requests', async (c) => { // 업그레이드 신청
  const userId = c.get('user').id; // 신청자
  const config = getBankConfig(); // 설정 확인
  if (!config.configured || !getPaymentMethods().includes('bank')) return c.json({ message: '계좌이체 결제가 아직 설정되지 않았습니다. 문의해 주세요.' }, 503); // 미설정 시 접수 거부
  const parsed = requestSchema.safeParse(await c.req.json().catch(() => null)); // 입력 검증
  if (!parsed.success) return c.json({ message: '입금자명(2~30자)을 확인해 주세요.' }, 400); // 형식 오류
  const pending = await prisma.subscription.findFirst({ where: { userId, paymentStatus: 'pending', paymentId: { startsWith: BANK_PREFIX } } }); // 중복 신청 확인
  if (pending) return c.json({ message: '입금 확인 대기 중인 신청이 있습니다.', request: pending }, 409); // 중복 차단
  const ref = randomBytes(4).toString('hex').toUpperCase(); // 신청번호 8자리
  const request = await prisma.subscription.create({ data: { userId, plan: 'PRO', paymentStatus: 'pending', amount: config.priceKrw, currency: 'KRW', paymentId: `${BANK_PREFIX}${ref}:${parsed.data.depositorName.replace(/:/g, '')}` } }); // 스키마 변경 없이 기존 모델에 저장
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }); // 알림에 표시할 정보
  notifyAdminUpgradeRequest(user?.name || '회원', user?.email || '', 'PRO').catch(() => {}); // 알림 실패가 신청을 막지 않게 한다
  return c.json({ request, ref }, 201); // 접수 결과
}); // 신청 끝

bankTransfer.delete('/requests/:id', async (c) => { // 대기 중 신청 취소
  const result = await prisma.subscription.updateMany({ where: { id: c.req.param('id'), userId: c.get('user').id, paymentStatus: 'pending', paymentId: { startsWith: BANK_PREFIX } }, data: { paymentStatus: 'cancelled', cancelledAt: new Date() } }); // 삭제하지 않고 이력 보존
  return result.count === 1 ? c.json({ ok: true }) : c.json({ message: '취소할 수 있는 신청이 없습니다.' }, 404); // 본인·대기 건만 취소
}); // 취소 끝

bankTransfer.use('/admin/*', async (c, next) => { // 아래 경로는 관리자 전용
  if (c.get('user').role !== 'ADMIN') return c.json({ message: '관리자만 접근할 수 있습니다.' }, 403); // 권한 없음
  await next(); // 통과
}); // 관리자 검사 끝

bankTransfer.get('/admin/pending', async (c) => { // 입금 확인 대기 목록
  const requests = await prisma.subscription.findMany({ where: { paymentStatus: 'pending', paymentId: { startsWith: BANK_PREFIX } }, orderBy: { createdAt: 'asc' }, include: { user: { select: { name: true, email: true, company: true } } } }); // 오래된 순
  return c.json({ requests }); // 목록
}); // 목록 끝

bankTransfer.post('/admin/:id/approve', async (c) => { // 입금 확인 후 승인
  const parsed = approveSchema.safeParse(await c.req.json().catch(() => null)); // 확인 금액 필수
  if (!parsed.success) return c.json({ message: '확인한 입금액을 입력하세요.' }, 400); // 누락
  const target = await prisma.subscription.findFirst({ where: { id: c.req.param('id'), paymentStatus: 'pending', paymentId: { startsWith: BANK_PREFIX } } }); // 대기 건 조회
  if (!target) return c.json({ message: '대기 중인 신청이 아닙니다.' }, 404); // 이미 처리됨
  if (parsed.data.receivedAmount < (target.amount ?? Infinity)) return c.json({ message: '입금액이 신청 금액보다 적어 승인할 수 없습니다.' }, 422); // 부분 입금 차단
  const now = new Date(); // 처리 시각
  const exchangeRate = await getKrwPerUsd().catch(() => null); // 환율 실패가 승인을 막지 않게 한다
  const done = await prisma.$transaction(async (tx) => { // 구독과 플랜을 함께 변경
    const updated = await tx.subscription.updateMany({ where: { id: target.id, paymentStatus: 'pending' }, data: { paymentStatus: 'completed', approvedAt: now, approvedBy: c.get('user').id, startedAt: now, expiresAt: new Date(now.getTime() + SUBSCRIPTION_DAYS * 86_400_000), exchangeRate } }); // 대기 상태일 때만 갱신(동시 승인 방지)
    if (updated.count !== 1) return false; // 다른 관리자가 먼저 처리
    await tx.user.update({ where: { id: target.userId }, data: { plan: 'PRO' } }); // 이용 권한 부여
    return true; // 성공
  }); // 트랜잭션 끝
  if (!done) return c.json({ message: '이미 처리된 신청입니다.' }, 409); // 충돌 안내
  createNotification({ userId: target.userId, type: 'payment_success', title: '입금 확인 완료', message: `Pro 플랜이 ${SUBSCRIPTION_DAYS}일간 활성화되었습니다.`, link: '/billing' }).catch(() => {}); // 사용자 알림
  return c.json({ ok: true }); // 완료
}); // 승인 끝

bankTransfer.post('/admin/:id/reject', async (c) => { // 미입금 등으로 반려
  const result = await prisma.subscription.updateMany({ where: { id: c.req.param('id'), paymentStatus: 'pending', paymentId: { startsWith: BANK_PREFIX } }, data: { paymentStatus: 'rejected' } }); // 대기 건만 반려
  return result.count === 1 ? c.json({ ok: true }) : c.json({ message: '대기 중인 신청이 아닙니다.' }, 404); // 결과
}); // 반려 끝

export default bankTransfer; // 마운트용

/**
 * @jest-environment node
 */
// 배포되는 server/src 코드를 직접 검증한다(DB는 모의 객체)
import fs from 'node:fs'; // 스크립트 파일 읽기
import { CATALOG, evaluate, normalizeKind, validateAssetRows } from '../../server/src/lib/diagnosis-core'; // 판정 로직
import { getBankConfig, getPaymentMethods, toUsd } from '../../server/src/lib/bank-transfer'; // 결제 로직
import { planMigration } from '../../server/src/lib/workspace-migration'; // 이관 로직
import { toAssetRows, decodeText } from '../lib/csv'; // 파일 해석

const mockDb = { user: { findUnique: jest.fn(), update: jest.fn() }, subscription: { findFirst: jest.fn(), updateMany: jest.fn(), create: jest.fn(), findMany: jest.fn() }, asset: { findUnique: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), createMany: jest.fn() }, organizationMember: { findFirst: jest.fn(), findMany: jest.fn() }, organization: { findFirst: jest.fn(), findMany: jest.fn() }, scanUpload: { findUnique: jest.fn(), findMany: jest.fn() }, $transaction: jest.fn() }; // 필요한 모델만 모의
let mockUser = { id: 'u1', role: 'USER', plan: 'FREE' }; // 로그인 사용자
jest.mock('../../server/src/lib/prisma', () => ({ prisma: mockDb })); // DB 대체
jest.mock('../../server/src/middleware/auth', () => ({ requireSession: async (c: any, next: any) => { c.set('user', mockUser); await next(); } })); // 인증 대체
jest.mock('../../server/src/lib/plan-guard', () => ({ checkAssetLimit: async () => ({ allowed: true, used: 2, max: 3 }), checkDiagnosticLimit: async () => ({ allowed: true }) })); // 한도 대체
jest.mock('../../server/src/lib/notifications', () => ({ createNotification: async () => {}, notifyAdminUpgradeRequest: async () => {} })); // 알림 대체
jest.mock('../../server/src/lib/exchange-rate', () => ({ getKrwPerUsd: async () => 1400 })); // 환율 대체

const json = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); // 요청 생성
beforeEach(() => { jest.clearAllMocks(); mockUser = { id: 'u1', role: 'USER', plan: 'FREE' }; }); // 테스트 격리

describe('카탈로그와 스크립트', () => { // 항목 정합성
  const scripts = Object.entries(CATALOG).filter(([, e]) => e.script); // 스크립트가 있는 유형
  it.each(scripts)('%s 스크립트는 자동 항목을 빠짐없이 다루고 없는 코드를 쓰지 않는다', (_kind, entry) => { // 유형별 검사
    const src = fs.readFileSync(`web/public/audit/${entry.script}`, 'utf8'); // 스크립트 원문
    const used = new Set(src.match(/C[A-Z]-\d{2}/g)); // 등장 코드
    entry.items.filter((i) => i.auto).forEach((i) => expect(used).toContain(i.code)); // 자동 항목 존재
    used.forEach((code) => expect(entry.items.map((i) => i.code)).toContain(code)); // 미등록 코드 없음
  }); // 검사 끝
  it('요청한 6개 유형(서버는 unix·windows)을 모두 제공한다', () => { // 범위 확인
    for (const k of ['UNIX', 'WINDOWS', 'NETWORK', 'DATABASE', 'SECURITY', 'CLOUD', 'PC'] as const) expect(CATALOG[k].items.length).toBeGreaterThan(0); // 항목 존재
  }); // 끝
  it('코드는 전체에서 중복되지 않는다', () => { const all = Object.values(CATALOG).flatMap((e) => e.items.map((i) => i.code)); expect(new Set(all).size).toBe(all.length); }); // 고유성
}); // 묶음 끝

describe('판정 로직', () => { // 점수·분류·CSV
  it('판정이 없으면 점수는 null', () => expect(evaluate('PC', []).score).toBeNull()); // 가짜 100점 방지
  it('점수와 점검률을 함께 계산한다', () => { const r = evaluate('UNIX', [{ code: 'CU-01', status: 'SAFE' }, { code: 'CU-02', status: 'VULNERABLE' }]); expect([r.score, r.coverage, r.critical]).toEqual([50, 20, 1]); }); // 같은 가중치 1:1
  it('다른 유형의 코드를 알린다', () => expect(evaluate('PC', [{ code: 'CU-01', status: 'SAFE' }]).unknown).toEqual(['CU-01'])); // 파일 혼동
  it.each([['서버', 'Windows 2022', 'WINDOWS'], ['SERVER', 'Ubuntu', 'UNIX'], ['서버', '', 'ETC'], ['방화벽', '', 'SECURITY'], ['DB', '', 'DATABASE'], ['ENDPOINT', '', 'PC'], ['프린터', '', 'ETC']])('%s(%s) → %s', (t, os, k) => expect(normalizeKind(t, os)).toBe(k)); // 유형 변환
  it('필수값 누락과 중복 행을 줄 번호로 알려준다', () => { const r = validateAssetRows([{ name: 'a', type: 'PC', address: '1' }, { name: 'a', type: 'PC', address: '1' }, { name: '', type: '', address: '' }], []); expect(r.errors.map((e) => e.line)).toEqual([3, 4]); }); // 오류 위치
  it('한글 헤더·따옴표 CSV와 UTF-16 파일을 읽는다', () => { // 파일 해석
    expect(toAssetRows('\uFEFF자산명,유형,주소\r\n"웹, 1",웹,10.0.0.1\r\n')[0]).toMatchObject({ name: '웹, 1', type: '웹', address: '10.0.0.1' }); // 쉼표 보존
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00]).buffer)).toBe('A'); // PowerShell 출력
  }); // 끝
}); // 묶음 끝

describe('결제와 이관', () => { // 순수 로직
  it('계좌 설정이 불완전하면 접수하지 않는다', () => expect(getBankConfig({ BANK_TRANSFER_BANK: 'x' }).configured).toBe(false)); // 안전 기본값
  it('기본 결제 수단은 계좌이체', () => expect(getPaymentMethods({})).toEqual(['bank'])); // PayPal은 꺼짐
  it('원화 매출을 달러로 환산한다', () => expect(toUsd({ amount: 70000, currency: 'KRW', exchangeRate: 1400 }, 49)).toBe(50)); // MRR 보호
  it('데모 자산은 이관하지 않고 실데이터만 이관한다', () => { // 이관 계획
    const plan = planMigration({ assets: [{ id: 'a', hostname: 'demo' }, { id: 'b', hostname: 'real', osType: 'Linux' }], vulnerabilities: [{ assetId: 'a', scanId: 'demo-scan' }, { assetId: 'b', scanId: 's1', status: 'VULNERABLE', severity: 'HIGH', code: 'U-01', title: 't' }] }); // 입력
    expect(plan.skippedDemo).toBe(1); // 데모 제외
    expect(plan.assets).toEqual([expect.objectContaining({ name: 'real', kind: 'UNIX', score: 0 })]); // 실데이터
  }); // 끝
}); // 묶음 끝

describe('API', () => { // 라우트 동작
  it('타인 자산에는 진단을 저장할 수 없다', async () => { // 접근 통제
    const app = (await import('../../server/src/routes/diagnosis')).default; // 라우터
    mockDb.asset.findUnique.mockResolvedValue(null); // 대상 없음
    const res = await app.request('/runs', json({ assetId: 'x', source: 'manual', results: [{ code: 'CU-01', status: 'SAFE' }] })); // 요청
    expect(res.status).toBe(404); // 거부
    expect(mockDb.asset.findUnique).toHaveBeenCalledWith({ where: { id: 'x' }, select: expect.any(Object) }); // ID로 조회 후 권한 판정
  }); // 끝
  it('소속 조직의 공유 자산은 진단할 수 있다', async () => { // 조직 공유
    const app = (await import('../../server/src/routes/diagnosis')).default; // 라우터
    mockDb.asset.findUnique.mockResolvedValue({ id: 'a1', userId: 'other', organizationId: 'org1', name: 'n', type: 'PC', os: null }); // 타인이 만든 조직 자산
    mockDb.organizationMember.findFirst.mockResolvedValue({ organizationId: 'org1', role: 'MEMBER', organization: { name: 'Org' } }); // 멤버십 있음
    mockDb.scanUpload.findUnique.mockResolvedValue(null); // 중복 없음
    mockDb.$transaction.mockResolvedValue({ id: 'r1' }); // 저장 성공
    const res = await app.request('/runs', json({ assetId: 'a1', source: 'manual', results: [{ code: 'CP-01', status: 'SAFE' }] })); // 요청
    expect(res.status).toBe(200); // 허용
  }); // 끝
  it('소속하지 않은 조직의 자산은 진단할 수 없다', async () => { // 조직 격리
    const app = (await import('../../server/src/routes/diagnosis')).default; // 라우터
    mockDb.asset.findUnique.mockResolvedValue({ id: 'a1', userId: 'other', organizationId: 'org1', name: 'n', type: 'PC', os: null }); // 타 조직 자산
    mockDb.organizationMember.findFirst.mockResolvedValue(null); // 멤버십 없음
    mockDb.organization.findFirst.mockResolvedValue(null); // 소유 조직도 아님
    const res = await app.request('/runs', json({ assetId: 'a1', source: 'manual', results: [{ code: 'CP-01', status: 'SAFE' }] })); // 요청
    expect(res.status).toBe(403); // 거부
    expect(mockDb.$transaction).not.toHaveBeenCalled(); // 저장 없음
  }); // 끝
  it('일괄 등록은 요금제 한도를 넘기지 않고 미리보기는 저장하지 않는다', async () => { // 한도
    const app = (await import('../../server/src/routes/diagnosis')).default; // 라우터
    mockDb.asset.findMany.mockResolvedValue([]); // 기존 없음
    const rows = [1, 2, 3].map((n) => ({ name: `a${n}`, type: 'PC', address: `${n}` })); // 3행
    const body = await (await app.request('/assets/import', json({ rows }))).json(); // 기본 dryRun
    expect([body.accepted.length, body.overLimit]).toEqual([1, 2]); // 남은 1자리
    expect(mockDb.asset.createMany).not.toHaveBeenCalled(); // 저장 없음
  }); // 끝
  it('일반 사용자는 입금 승인을 할 수 없다', async () => { // 권한
    const app = (await import('../../server/src/routes/bank-transfer')).default; // 라우터
    expect((await app.request('/admin/s1/approve', json({ receivedAmount: 1 }))).status).toBe(403); // 거부
  }); // 끝
  it('입금액이 부족하면 승인하지 않는다', async () => { // 부분 입금
    const app = (await import('../../server/src/routes/bank-transfer')).default; // 라우터
    mockUser = { id: 'admin', role: 'ADMIN', plan: 'FREE' }; // 관리자
    mockDb.subscription.findFirst.mockResolvedValue({ id: 's1', userId: 'u1', amount: 70000 }); // 대기 건
    expect((await app.request('/admin/s1/approve', json({ receivedAmount: 69999 }))).status).toBe(422); // 거부
    expect(mockDb.$transaction).not.toHaveBeenCalled(); // 변경 없음
  }); // 끝
}); // 묶음 끝

// 통합 진단 API: 자산 일괄 등록, 유형별 체크리스트, 결과 저장을 서버 DB 한 곳에서 처리한다
import { createHash } from 'node:crypto'; // 동일 결과 중복 저장을 막는 해시
import { Hono } from 'hono'; // 라우터
import { z } from 'zod'; // 입력 검증
import { prisma } from '../lib/prisma.js'; // DB 클라이언트
import { requireSession } from '../middleware/auth.js'; // 로그인 필수
import { checkAssetLimit, checkDiagnosticLimit } from '../lib/plan-guard.js'; // 요금제 한도(우회 경로가 없도록 동일 함수 사용)
import { CATALOG, evaluate, normalizeKind, validateAssetRows } from '../lib/diagnosis-core.js'; // 순수 판정 로직
import { assertAssetAccess, resolveUserOrgIds, WorkspaceError } from '../lib/tenancy.js'; // 조직 자산 접근 판정

const diagnosis = new Hono(); // 이 모듈의 라우터
diagnosis.use('*', requireSession); // 모든 경로에 인증 적용

const importSchema = z.object({ // 일괄 등록 요청 형식
  dryRun: z.boolean().default(true), // 기본은 미리보기(실수로 저장되지 않게)
  rows: z.array(z.object({ name: z.string(), type: z.string(), address: z.string(), os: z.string().optional(), owner: z.string().optional(), location: z.string().optional() })).min(1).max(500), // 한 번에 500행까지
}); // 형식 끝

const runSchema = z.object({ // 진단 저장 요청 형식
  assetId: z.string().min(1).max(64), // 대상 자산
  source: z.enum(['script', 'manual']), // 결과의 출처(감사 시 구분)
  results: z.array(z.object({ code: z.string().max(8), status: z.enum(['SAFE', 'VULNERABLE', 'MANUAL', 'NA']), evidence: z.string().max(4000).optional() })).min(1).max(200), // 항목별 판정
}); // 형식 끝

diagnosis.get('/catalog', (c) => c.json({ catalog: CATALOG })); // 화면이 체크리스트를 서버 원본에서 받아 간다

diagnosis.get('/assets', async (c) => { // 전체 자산의 진단 현황
  const userId = c.get('user').id; // 세션 사용자
  const orgIds = await resolveUserOrgIds(userId); // 소속 조직만 조회(다른 조직 차단)
  const assetWhere = { OR: [{ userId, organizationId: null }, ...(orgIds.length ? [{ organizationId: { in: orgIds } }] : [])] }; // 개인+소속 조직
  const assets = await prisma.asset.findMany({ where: assetWhere, orderBy: { createdAt: 'desc' } }); // 접근 가능한 자산
  const uploads = await prisma.scanUpload.findMany({ where: { OR: [{ userId, organizationId: null }, ...(orgIds.length ? [{ organizationId: { in: orgIds } }] : [])], assetId: { not: null } }, orderBy: { createdAt: 'desc' }, select: { assetId: true, score: true, createdAt: true, critical: true, high: true } }); // 최신순 진단 이력
  const latest = new Map<string, (typeof uploads)[number]>(); // 자산별 최신 진단
  for (const u of uploads) if (u.assetId && !latest.has(u.assetId)) latest.set(u.assetId, u); // 처음 만나는 값이 최신
  return c.json({ // 현황 응답
    assets: assets.map((a) => ({ id: a.id, name: a.name, address: a.address, type: a.type, os: a.os, kind: normalizeKind(a.type, a.os ?? ''), last: latest.get(a.id) ?? null })), // 미진단은 last=null
  }); // 응답 끝
}); // 현황 끝

diagnosis.post('/assets/import', async (c) => { // 회사 자산목록 일괄 등록
  const userId = c.get('user').id; // 등록 주체
  const parsed = importSchema.safeParse(await c.req.json().catch(() => null)); // 본문 검증
  if (!parsed.success) return c.json({ message: '입력 형식이 올바르지 않습니다. (최대 500행)' }, 400); // 형식 오류
  const existing = await prisma.asset.findMany({ where: { userId }, select: { name: true, address: true } }); // 중복 판정 기준
  const { valid, errors } = validateAssetRows(parsed.data.rows, existing); // 행 검증
  const limit = await checkAssetLimit(userId); // 요금제 자산 한도
  const room = limit.max === undefined || !Number.isFinite(limit.max) ? valid.length : Math.max(0, limit.max - (limit.used ?? existing.length)); // 남은 등록 가능 수
  const accepted = valid.slice(0, room); // 한도 안의 행만 등록
  const overLimit = valid.length - accepted.length; // 한도로 제외된 수(숨기지 않고 알린다)
  if (!parsed.data.dryRun && accepted.length > 0) { // 확정 요청일 때만 저장
    await prisma.asset.createMany({ data: accepted.map((r) => ({ userId, name: r.name, type: r.kind, address: r.address, os: r.os || null, responsiblePerson: r.owner || null, location: r.location || null })) }); // 표준 유형으로 저장
  } // 저장 끝
  return c.json({ dryRun: parsed.data.dryRun, accepted: accepted.map((r) => ({ line: r.line, name: r.name, kind: r.kind })), errors, overLimit }); // 처리 결과
}); // 일괄 등록 끝

diagnosis.post('/runs', async (c) => { // 스크립트 결과 업로드와 수동 점검의 공통 저장 경로
  const userId = c.get('user').id; // 저장 주체
  const parsed = runSchema.safeParse(await c.req.json().catch(() => null)); // 본문 검증
  if (!parsed.success) return c.json({ message: '진단 결과 형식이 올바르지 않습니다.' }, 400); // 형식 오류
  const { assetId, source, results } = parsed.data; // 검증된 값
  const asset = await prisma.asset.findUnique({ where: { id: assetId }, select: { id: true, userId: true, organizationId: true, name: true, type: true, os: true } }); // ID로 조회 후 권한 판정
  if (!asset) return c.json({ message: '자산을 찾을 수 없습니다.' }, 404); // 존재 여부를 노출하지 않는다
  try {
    await assertAssetAccess(userId, asset, 'write'); // 본인 자산 또는 소속 조직 자산(MEMBER+)
  } catch (error) {
    if (error instanceof WorkspaceError) return c.json({ message: error.message }, 403);
    throw error;
  }
  const limit = await checkDiagnosticLimit(userId); // 월 진단 한도
  if (!limit.allowed) return c.json({ message: limit.reason, code: limit.code, upgrade: true }, 403); // 한도 초과
  const kind = normalizeKind(asset.type, asset.os ?? ''); // 자산 유형 결정
  const report = evaluate(kind, results); // 판정과 점수 계산
  if (report.unknown.length > 0) return c.json({ message: `${CATALOG[kind].label} 점검에 없는 코드입니다: ${report.unknown.slice(0, 5).join(', ')}` }, 422); // 유형이 다른 파일 차단
  if (report.score === null) return c.json({ message: '양호 또는 취약으로 판정한 항목이 1건 이상 필요합니다.' }, 422); // 빈 결과를 100점으로 저장하지 않는다
  const score = report.score; // 아래 트랜잭션에서 쓸 확정 점수
  const fileHash = createHash('sha256').update(JSON.stringify([userId, assetId, source, results])).digest('hex'); // 같은 제출의 중복 저장 방지
  if (await prisma.scanUpload.findUnique({ where: { fileHash }, select: { id: true } })) return c.json({ message: '이미 저장된 진단 결과입니다.' }, 409); // 중복 안내
  const findings = report.vulnerable.map((r) => ({ title: `[${r.code}] ${r.title}`, severity: r.severity.toLowerCase(), description: r.evidence || r.check, recommendation: r.fix })); // 기존 보고서 화면과 같은 형태
  const upload = await prisma.$transaction(async (tx) => { // 진단·취약점·보고서를 한 번에 저장(부분 저장 방지)
    const created = await tx.scanUpload.create({ data: { userId, organizationId: asset.organizationId, assetId, fileName: `${source}-${kind}.json`, originalName: asset.name, status: 'analyzed', score, critical: report.critical, high: report.high, medium: report.medium, low: report.low, rawResult: JSON.stringify({ kind, source, coverage: report.coverage, results: report.rows.map(({ code, status, evidence }) => ({ code, status, evidence })) }), findings: JSON.stringify(findings), fileHash } }); // 진단 이력
    if (findings.length > 0) await tx.vulnerability.createMany({ data: findings.map((f) => ({ scanUploadId: created.id, title: f.title, severity: f.severity, description: f.description, recommendation: f.recommendation, assetName: asset.name })) }); // 조치 추적 대상
    await tx.report.create({ data: { userId, assetId, title: `${asset.name} 진단 보고서`, type: 'summary', status: 'draft', content: JSON.stringify({ scanUploadId: created.id, summary: { score, coverage: report.coverage, critical: report.critical, high: report.high, medium: report.medium, low: report.low }, findings }) } }); // 보고서 초안
    return created; // 저장한 진단 반환
  }); // 트랜잭션 끝
  return c.json({ id: upload.id, score, coverage: report.coverage, vulnerable: findings.length }); // 요약 응답
}); // 저장 끝

export default diagnosis; // 서버 진입점에서 마운트

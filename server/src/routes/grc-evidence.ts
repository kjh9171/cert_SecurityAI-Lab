import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { sanitizeText } from '../lib/sanitize.js';
import { logActivity } from '../lib/activity.js';
import { sendTelegramAlert } from '../lib/telegram.js';
import { grcAuditPackagesTotal } from '../lib/metrics.js';
import { resolveWorkspace, WorkspaceError, canWrite } from '../lib/tenancy.js';
import { retrieveControls } from '../lib/retrieval.js';
import {
  generateAuditPackage,
  type EvidenceAttachment,
  type AuditControlRow,
} from '../lib/audit-package.js';
import { parseEvidenceUrl, readEvidenceFile } from '../lib/evidence-storage.js';
import { reviewEvidenceVision } from '../lib/vision-review.js';
import { requireSession } from '../middleware/auth.js';

const grcEvidence = new Hono();

grcEvidence.use('*', requireSession);

const CODE_RE = /^\d+(\.\d+)+$/;
const MAX_TEXT = 8000;

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 파일당 20MB
const MAX_TOTAL_ATTACH_BYTES = 60 * 1024 * 1024; // 총 60MB

const VISION_MIME = new Set(['image/png', 'image/jpeg']);
const MAX_VISION_BYTES = 10 * 1024 * 1024;

function evidenceWhere(workspace: { userId: string; organizationId: string | null }) {
  return workspace.organizationId
    ? { organizationId: workspace.organizationId }
    : { userId: workspace.userId, organizationId: null };
}

// GET /api/grc/evidence
grcEvidence.get('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: '증적 관리는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      403,
    );
  }

  const organizationId = c.req.query('organizationId') ?? undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  const evidences = await prisma.evidence.findMany({
    where: evidenceWhere(workspace),
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return c.json({
    evidences,
    workspace: { organizationId: workspace.organizationId, role: workspace.role },
  });
});

// POST /api/grc/evidence
grcEvidence.post('/', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: '증적 관리는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
      403,
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 JSON 요청입니다.' }, 400);
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const title = sanitizeText(typeof raw.title === 'string' ? raw.title : '').trim();
  if (!title) {
    return c.json({ message: 'title이 필요합니다.' }, 400);
  }

  const docType = raw.docType === 'POLICY' ? 'POLICY' : 'EVIDENCE';

  // filePath 검증: 비공개 업로드 경로만 허용 (경로 탈출 방지)
  let filePath: string | null = null;
  if (typeof raw.filePath === 'string' && raw.filePath.trim()) {
    const fp = raw.filePath.trim();
    if (!fp.startsWith('/api/uploads/evidence/') || fp.includes('..')) {
      return c.json({ message: '유효하지 않은 filePath 입니다.' }, 400);
    }
    filePath = fp.slice(0, 512);
  }

  const extractedText =
    typeof raw.extractedText === 'string' ? sanitizeText(raw.extractedText).slice(0, MAX_TEXT) : null;

  // 매핑 통제항목 코드 검증
  let mappedControlCodes = Array.isArray(raw.mappedControlCodes)
    ? Array.from(new Set(raw.mappedControlCodes.filter((c): c is string => typeof c === 'string' && CODE_RE.test(c.trim())).map((c) => c.trim()))).slice(0, 20)
    : [];

  const organizationId =
    typeof raw.organizationId === 'string' && raw.organizationId.trim() ? raw.organizationId.trim() : undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  if (!canWrite(workspace)) {
    return c.json({ message: '증적을 등록할 권한이 없습니다.' }, 403);
  }

  // 자동 태깅: 코드 미지정 시 제목+추출텍스트로 근거 검색 (환각 방지 동일 원칙)
  let autoTagged = false;
  if (mappedControlCodes.length === 0) {
    try {
      const retrieved = await retrieveControls(`${title} ${extractedText ?? ''}`.trim(), { limit: 5, minScore: 3 });
      mappedControlCodes = retrieved.map((control) => control.code);
      autoTagged = mappedControlCodes.length > 0;
    } catch (e) {
      console.error('evidence auto-tag retrieval failed:', e);
    }
  }

  // 매핑 코드가 실제 마스터에 존재하는지 검증 (임의 코드 주입 방지)
  if (mappedControlCodes.length > 0) {
    const existing = await prisma.iSMSControl.findMany({
      where: { code: { in: mappedControlCodes } },
      select: { code: true },
    });
    mappedControlCodes = existing.map((e) => e.code);
  }

  const evidence = await prisma.evidence.create({
    data: {
      userId: user.id,
      organizationId: workspace.organizationId,
      title,
      docType,
      filePath,
      extractedText,
      mappedControlCodes,
      version: '1.0',
    },
  });

  await logActivity({
    userId: user.id,
    type: 'GAP_UPDATE',
    action: '증적 등록',
    target: `workspace=${workspace.organizationId ?? 'PERSONAL'} docType=${docType} controls=${mappedControlCodes.join(',')} autoTagged=${autoTagged}`,
  }).catch(() => {});

  return c.json(
    { evidence, autoTagged, workspace: { organizationId: workspace.organizationId, role: workspace.role } },
    201,
  );
});

// GET /api/grc/evidence/export?year=2026&organizationId=
// 심사 증적 패키지(ZIP) 생성 — Enterprise(Audit Pack) 전용.
// 컨트롤 코드별 폴더 + 목차 CSV + 요약 MD + Evidence 실파일 첨부 + SHA-256 영수증.
grcEvidence.get('/export', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'ENTERPRISE')) {
    return c.json(
      { message: '심사 증적 패키징은 Enterprise/Audit Pack 플랜에서만 이용 가능합니다.', upgrade: true },
      403,
    );
  }

  const year = Number(c.req.query('year') ?? new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return c.json({ message: 'year는 2000~2100 사이여야 합니다.' }, 400);
  }
  const organizationId = c.req.query('organizationId') ?? undefined;

  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  // 대상 사용자 집합: 조직이면 조직 멤버 전체, 아니면 본인
  let targetUserIds = [user.id];
  let workspaceName = '개인 워크스페이스';
  if (workspace.organizationId) {
    const members = await prisma.organizationMember.findMany({
      where: { organizationId: workspace.organizationId },
      select: { userId: true },
    });
    targetUserIds = members.map((m) => m.userId);
    workspaceName = workspace.organizationName ?? `조직 ${workspace.organizationId}`;
  }

  // GAP 분석 결과 (year 기준) — 통제항목 마스터와 조인
  const [controls, gaps] = await Promise.all([
    prisma.iSMSControl.findMany({ orderBy: [{ order: 'asc' }] }),
    prisma.gapAnalysis.findMany({
      where: workspace.organizationId
        ? { year, OR: [{ organizationId: workspace.organizationId }, { userId: { in: targetUserIds } }] }
        : { userId: { in: targetUserIds }, year },
    }),
  ]);
  const gapByControl = new Map(gaps.map((g) => [g.complianceItemId, g]));

  const rows: AuditControlRow[] = controls.map((control) => {
    const gap = gapByControl.get(control.id);
    return {
      controlCode: control.code,
      domain: control.domain,
      area: control.area,
      title: control.title,
      status: gap?.status ?? 'NOT_ASSESSED',
      score: gap?.score ?? 0,
      operationStatus: gap?.operationStatus ?? null,
      remediation: gap?.remediation ?? null,
      updatedAt: gap?.updatedAt ?? null,
    };
  });

  // Evidence 실파일 로딩 (매핑된 컨트롤 폴더에 첨부)
  const evidences = await prisma.evidence.findMany({
    where: workspace.organizationId
      ? { organizationId: workspace.organizationId }
      : { userId: user.id, organizationId: null },
    orderBy: { createdAt: 'asc' },
    take: 200,
  });

  const attachments: EvidenceAttachment[] = [];
  const missing: string[] = [];
  let totalBytes = 0;
  for (const ev of evidences) {
    if (!ev.filePath) continue;
    const ref = parseEvidenceUrl(ev.filePath);
    if (!ref) {
      missing.push(`${ev.title} — filePath 형식 오류`);
      continue;
    }
    try {
      const file = await readEvidenceFile(ref);
      if (!file) {
        missing.push(`${ev.title} — 파일을 찾을 수 없음 (${ev.filePath})`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        missing.push(`${ev.title} — 파일 크기 초과(20MB)로 제외`);
        continue;
      }
      if (totalBytes + file.size > MAX_TOTAL_ATTACH_BYTES) {
        missing.push(`${ev.title} — 패키지 총 용량(60MB) 초과로 제외`);
        continue;
      }
      totalBytes += file.size;
      for (const code of ev.mappedControlCodes) {
        attachments.push({ controlCode: code, fileName: ref.fileName, buffer: file.data });
      }
    } catch {
      missing.push(`${ev.title} — 파일을 찾을 수 없음 (${ev.filePath})`);
    }
  }

  const pkg = await generateAuditPackage({
    year,
    workspaceName,
    generatedByName: user.name ?? null,
    rows,
    attachments,
    missing,
  });

  const sha256 = pkg.sha256;
  await logActivity({
    userId: user.id,
    type: 'REPORT_CREATE',
    action: '심사 증적 패키지 생성',
    target: `workspace=${workspace.organizationId ?? 'PERSONAL'} year=${year} controls=${pkg.controlCount} attachments=${pkg.attachmentCount} missing=${missing.length} sha256=${sha256.slice(0, 16)}…`,
  }).catch(() => {});

  // Telegram 감사 알림 (설정된 경우에만, best-effort) — PII 제외
  sendTelegramAlert(
    [
      '<b>심사 증적 패키지 생성</b>',
      `• 연도: ${year}`,
      `• 워크스페이스: ${workspace.organizationId ? '조직' : '개인'}`,
      `• 통제항목: ${pkg.controlCount}개 · 첨부: ${pkg.attachmentCount}건 · 누락: ${missing.length}건`,
      `• SHA-256: ${sha256.slice(0, 32)}…`,
    ].join('\n'),
  ).catch(() => {});

  grcAuditPackagesTotal.inc();

  const headers: Record<string, string> = {
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${pkg.filename}"`,
    'Content-Length': String(pkg.buffer.length),
    'X-Package-Sha256': sha256,
    'X-Package-Control-Count': String(pkg.controlCount),
    'X-Package-Attachment-Count': String(pkg.attachmentCount),
    'X-Package-Missing-Count': String(missing.length),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  };

  return c.body(new Uint8Array(pkg.buffer), 200, headers);
});

// POST /api/grc/evidence/vision
// multipart/form-data: file=<image/png|jpeg>, organizationId?=
// 비전 모델로 증적 이미지를 분석하여 { extractedText, summary, suggestedControlCodes, aiReviewComment } 반환.
grcEvidence.post('/vision', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '증적 AI 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ message: 'multipart/form-data 요청이 필요합니다.' }, 400);
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return c.json({ message: 'file이 필요합니다.' }, 400);
  }
  if (!VISION_MIME.has(file.type)) {
    return c.json({ message: '비전 분석은 PNG/JPEG만 지원합니다. (PDF/문서는 텍스트로 붙여넣기)' }, 415);
  }
  if (file.size > MAX_VISION_BYTES) {
    return c.json({ message: '파일은 최대 10MB까지 가능합니다.' }, 413);
  }

  const organizationId = formData.get('organizationId');
  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, {
      organizationId:
        typeof organizationId === 'string' && organizationId.trim() ? organizationId.trim() : undefined,
    });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  if (!canWrite(workspace)) {
    return c.json({ message: '증적을 등록할 권한이 없습니다.' }, 403);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString('base64');

  const result = await reviewEvidenceVision({ base64, mimeType: file.type });

  return c.json({
    ...result,
    workspace: { organizationId: workspace.organizationId, role: workspace.role },
  });
});

export default grcEvidence;

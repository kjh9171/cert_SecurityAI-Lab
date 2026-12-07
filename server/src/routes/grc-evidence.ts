import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { meetsPlan } from '../lib/plan-guard';
import { sanitizeText } from '../lib/sanitize';
import { logActivity } from '../lib/activity';
import { resolveWorkspace, WorkspaceError, canWrite } from '../lib/tenancy';
import { retrieveControls } from '../lib/retrieval';
import { requireSession } from '../middleware/auth';

const grcEvidence = new Hono();

grcEvidence.use('*', requireSession);

const CODE_RE = /^\d+(\.\d+)+$/;
const MAX_TEXT = 8000;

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

export default grcEvidence;

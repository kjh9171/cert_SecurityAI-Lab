import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { sanitizeText } from '../lib/sanitize.js';
import { logActivity } from '../lib/activity.js';
import { grcPolicyGenerationsTotal } from '../lib/metrics.js';
import { resolveWorkspace, WorkspaceError } from '../lib/tenancy.js';
import { isPolicyType, normalizeCompanyProfile } from '../lib/policy-templates.js';
import { generatePolicy } from '../lib/policy-generate.js';
import { markdownToDocxBuffer } from '../lib/docx.js';
import { requireSession } from '../middleware/auth.js';

const grcPolicy = new Hono();

grcPolicy.use('*', requireSession);

const MAX_MARKDOWN = 200_000;

/**
 * POST /api/grc/policy/export
 * Body: { markdown: string, title?: string }
 * AI 생성 정책 초안(마크다운)을 .docx 파일로 반환한다. (PRO)
 */
grcPolicy.post('/export', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '정책 보내기는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, 403);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ message: '잘못된 JSON 요청입니다.' }, 400);
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const markdown = typeof raw.markdown === 'string' ? raw.markdown : '';
  const title = sanitizeText(typeof raw.title === 'string' ? raw.title : '정책 초안').slice(0, 120) || '정책 초안';

  if (!markdown.trim()) {
    return c.json({ message: 'markdown 내용이 필요합니다.' }, 400);
  }
  if (markdown.length > MAX_MARKDOWN) {
    return c.json({ message: '문서가 너무 큽니다.' }, 400);
  }

  const buffer = await markdownToDocxBuffer(title, markdown);

  await logActivity({
    userId: user.id,
    type: 'MANUAL_UPDATE',
    action: '정책 DOCX 내보내기',
    target: `title=${title.slice(0, 40)} bytes=${buffer.length}`,
  }).catch(() => {});

  const filename = `${title.replace(/[\\/:*?"<>|]/g, '_')}.docx`;
  return c.body(new Uint8Array(buffer), 200, {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    'Content-Length': String(buffer.length),
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
});

// POST /api/grc/policy/generate
// 기업 프로파일 기반 정책 초안 생성 (PRO).
// Body: { policyType?: 'isms-policy' | 'privacy-policy' | 'internal-mgmt-plan',
//         profile: { companyName: string, industry?, employeeCount?, ceoName?,
//                    cloudStack?: string[], tools?: string[], dataCategories?: string[],
//                    environment?: 'on-premise' | 'cloud' | 'hybrid' },
//         save?: boolean, organizationId?: string }
grcPolicy.post('/generate', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json(
      { message: '정책 자동 생성은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true },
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

  // policyType 검증
  const policyType = raw.policyType ?? 'isms-policy';
  if (!isPolicyType(policyType)) {
    return c.json(
      { message: "policyType은 'isms-policy' | 'privacy-policy' | 'internal-mgmt-plan' 중 하나여야 합니다." },
      400,
    );
  }

  // profile 검증 (sanitize + 정규화)
  const profileInput = raw.profile as Record<string, unknown> | undefined;
  if (!profileInput || typeof profileInput !== 'object') {
    return c.json({ message: 'profile 객체가 필요합니다.' }, 400);
  }
  const sanitizedProfile = Object.fromEntries(
    Object.entries(profileInput).map(([k, v]) => {
      if (typeof v === 'string') return [k, sanitizeText(v)];
      if (Array.isArray(v)) return [k, v.map((x) => (typeof x === 'string' ? sanitizeText(x) : x))];
      return [k, v];
    }),
  );
  const profile = normalizeCompanyProfile(sanitizedProfile);
  if (!profile) {
    return c.json({ message: 'profile.companyName이 필요합니다.' }, 400);
  }

  const wantsSave = raw.save === true;
  const organizationId =
    typeof raw.organizationId === 'string' && raw.organizationId.trim() ? raw.organizationId.trim() : undefined;

  // 테넌시 가드: 조직 지정 시 멤버십 강제 검증
  let workspace;
  try {
    workspace = await resolveWorkspace(user.id, { organizationId });
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return c.json({ message: error.message }, 403);
    }
    throw error;
  }

  try {
    const result = await generatePolicy({ policyType, profile, userId: user.id });
    grcPolicyGenerationsTotal.inc();

    let savedManualId: string | null = null;
    if (wantsSave) {
      const manual = await prisma.operationManual.create({
        data: {
          userId: user.id,
          organizationId: workspace.organizationId,
          title: result.title,
          domain: 'policy',
          area: policyType,
          content: result.markdown,
          status: 'draft',
          version: '1.0',
        },
      });
      await prisma.manualVersion.create({
        data: {
          manualId: manual.id,
          userId: user.id,
          title: manual.title,
          content: manual.content,
          version: '1.0',
          status: 'draft',
          domain: manual.domain,
          area: manual.area,
          changeLog: 'AI 자동 생성 (v1.0 초안)',
        },
      });
      savedManualId = manual.id;
    }

    await logActivity({
      userId: user.id,
      type: 'MANUAL_UPDATE',
      action: 'AI 정책 초안 생성',
      target: `workspace=${workspace.organizationId ?? 'PERSONAL'} type=${policyType} source=${result.source} saved=${savedManualId ?? 'no'}`,
    }).catch(() => {});

    return c.json({
      title: result.title,
      markdown: result.markdown,
      policyType: result.policyType,
      source: result.source,
      groundedControls: result.groundedControls,
      piiMasked: result.piiMasked,
      generatedAt: result.generatedAt,
      savedManualId,
      workspace: {
        organizationId: workspace.organizationId,
        role: workspace.role,
      },
    });
  } catch (error) {
    console.error('policy generation error:', error);
    return c.json(
      { message: '정책 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' },
      500,
    );
  }
});

export default grcPolicy;

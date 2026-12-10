import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import { resolveWorkspace, WorkspaceError } from '../lib/tenancy.js';

const securityWorkspace = new Hono();

securityWorkspace.use('*', requireSession);

const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024;

const putBodySchema = z
  .object({
    payload: z.unknown(),
    clientUpdatedAt: z.string().max(64).optional(),
  })
  .strict();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface PayloadIdentity {
  tenantId: string;
  organizationId: string;
  lastUpdated: string;
}

function readPayloadIdentity(payload: unknown): PayloadIdentity | null {
  if (!isRecord(payload) || payload.version !== 1 || !isRecord(payload.tenant)) return null;
  const tenantId = payload.tenant.tenantId;
  const organizationId = payload.tenant.organizationId;
  if (typeof tenantId !== 'string' || typeof organizationId !== 'string') return null;
  const lastUpdated = typeof payload.lastUpdated === 'string' ? payload.lastUpdated : new Date(0).toISOString();
  return { tenantId, organizationId, lastUpdated };
}

securityWorkspace.get('/', async (c) => {
  const user = c.get('user');
  let allowedOrgIds: string[];
  try {
    const workspace = await resolveWorkspace(user.id);
    allowedOrgIds = [`org_${workspace.userId}`];
    if (workspace.organizationId) allowedOrgIds.push(`org_${workspace.organizationId}`);
  } catch (error) {
    if (error instanceof WorkspaceError) return c.json({ message: error.message }, 403);
    throw error;
  }

  const record = await prisma.securityWorkspace.findFirst({
    where: {
      tenantId: `tenant_${user.id}`,
      organizationId: { in: allowedOrgIds },
    },
    orderBy: { updatedAt: 'desc' },
  });

  if (!record) return c.json({ payload: null, updatedAt: null });
  return c.json({ payload: record.payload, updatedAt: record.updatedAt.toISOString() });
});

securityWorkspace.put('/', async (c) => {
  const user = c.get('user');
  const rawText = await c.req.text();
  if (new TextEncoder().encode(rawText).byteLength > MAX_PAYLOAD_BYTES) {
    return c.json({ message: '워크스페이스 데이터는 최대 2MB까지 저장할 수 있습니다.' }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return c.json({ message: 'JSON 본문이 올바르지 않습니다.' }, 400);
  }
  const parsed = putBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ message: '입력값이 올바르지 않습니다.' }, 400);
  }

  const identity = readPayloadIdentity(parsed.data.payload);
  if (!identity) {
    return c.json({ message: '워크스페이스 페이로드 형식이 올바르지 않습니다.' }, 400);
  }

  let allowedOrgIds: string[];
  try {
    const workspace = await resolveWorkspace(user.id);
    allowedOrgIds = [`org_${workspace.userId}`];
    if (workspace.organizationId) allowedOrgIds.push(`org_${workspace.organizationId}`);
  } catch (error) {
    if (error instanceof WorkspaceError) return c.json({ message: error.message }, 403);
    throw error;
  }

  // 다른 사용자의 테넌트를 사칭하거나, 소속되지 않은 조직으로 저장할 수 없다.
  if (identity.tenantId !== `tenant_${user.id}` || !allowedOrgIds.includes(identity.organizationId)) {
    return c.json({ message: '해당 테넌트에 접근할 수 없습니다.' }, 403);
  }

  const existing = await prisma.securityWorkspace.findUnique({
    where: {
      tenantId_organizationId: {
        tenantId: identity.tenantId,
        organizationId: identity.organizationId,
      },
    },
  });

  if (
    existing &&
    parsed.data.clientUpdatedAt &&
    existing.updatedAt.toISOString() > parsed.data.clientUpdatedAt
  ) {
    return c.json(
      {
        message: '서버에 더 최신 데이터가 있습니다. 동기화 후 다시 시도하세요.',
        payload: existing.payload,
        updatedAt: existing.updatedAt.toISOString(),
      },
      409,
    );
  }

  const saved = await prisma.securityWorkspace.upsert({
    where: {
      tenantId_organizationId: {
        tenantId: identity.tenantId,
        organizationId: identity.organizationId,
      },
    },
    create: {
      tenantId: identity.tenantId,
      organizationId: identity.organizationId,
      payload: parsed.data.payload as object,
      schemaVersion: 1,
      updatedBy: user.id,
    },
    update: {
      payload: parsed.data.payload as object,
      schemaVersion: 1,
      updatedBy: user.id,
    },
  });

  return c.json({ ok: true, updatedAt: saved.updatedAt.toISOString() });
});

export default securityWorkspace;

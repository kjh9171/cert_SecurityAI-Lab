/**
 * Phase 2 — 테넌시 가드.
 *
 * 명세 §Mandatory: 모든 핵심 테이블과 쿼리에 tenant(=organization)_id 격리 강제.
 * 이 코드베이스에서는 `userId` 스코프가 기본이며 `organizationId` 는 nullable.
 * 이 모듈은 "워크스페이스" 개념으로 둘을 통합한다:
 *
 *   PERSONAL  — organizationId 없음, 본인(userId) 데이터만 접근
 *   ORG       — 조직 멤버십 검증 후 해당 org 데이터 접근 (역할 부여)
 *
 * 원칙: 신규 쿼리는 반드시 workspaceWhere() / assertWorkspaceAccess() 를 통과해야 한다.
 */

import { Prisma } from '@prisma/client';
import { prisma } from './prisma.js';

export const WORKSPACE_ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER', 'AUDITOR'] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number] | 'PERSONAL';

export interface WorkspaceContext {
  userId: string;
  organizationId: string | null;
  organizationName: string | null;
  role: WorkspaceRole;
  plan: string;
}

/** Prisma where 절로 변환 — Asset / ScanUpload 등 organizationId를 가진 모델 전용. */
export function workspaceWhere(ctx: Pick<WorkspaceContext, 'userId' | 'organizationId'>):
  Prisma.AssetWhereInput {
  return ctx.organizationId
    ? { organizationId: ctx.organizationId }
    : { userId: ctx.userId, organizationId: null };
}

/** 레코드가 워크스페이스에 속하는지 판정 (읽기 거부의 근거). */
export function recordInWorkspace(
  ctx: Pick<WorkspaceContext, 'userId' | 'organizationId'>,
  record: { userId?: string | null; organizationId?: string | null },
): boolean {
  if (ctx.organizationId) return record.organizationId === ctx.organizationId;
  return (record.userId ?? null) === ctx.userId && (record.organizationId ?? null) === null;
}

const ROLE_RANK: Record<string, number> = {
  PERSONAL: 0,
  VIEWER: 1,
  AUDITOR: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

/** 최소 역할 검증. PERSONAL 워크스페이스는 VIEWER 취급. */
export function hasAtLeastRole(ctx: Pick<WorkspaceContext, 'role'>, minRole: Exclude<WorkspaceRole, 'PERSONAL'>): boolean {
  return (ROLE_RANK[ctx.role] ?? 0) >= ROLE_RANK[minRole];
}

/** 쓰기 권한: 개인 워크스페이스는 자기 글만, 조직은 MEMBER 이상. */
export function canWrite(ctx: Pick<WorkspaceContext, 'role'>): boolean {
  return ctx.role === 'PERSONAL' || hasAtLeastRole(ctx, 'MEMBER');
}

/** 감사/읽기 전용 권한: 조직이면 AUDITOR 이상, 개인이면 본인. */
export function canAudit(ctx: Pick<WorkspaceContext, 'role'>): boolean {
  return ctx.role === 'PERSONAL' || hasAtLeastRole(ctx, 'AUDITOR');
}

/**
 * 워크스페이스 해석. orgId 를 명시하면 멤버십을 강제 검증하고,
 * 없으면 사용자의 첫 번째 조직(생성일 순)을 기본값으로, 조직이 없으면 PERSONAL 반환.
 * @throws {WorkspaceError} 조직 미소속/미존재 시
 */
export class WorkspaceError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_MEMBER' | 'NOT_FOUND',
  ) {
    super(message);
    this.name = 'WorkspaceError';
  }
}

export async function resolveWorkspace(
  userId: string,
  opts: { organizationId?: string | null } = {},
): Promise<WorkspaceContext> {  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true },
  });
  const plan = user?.plan ?? 'FREE';

  if (opts.organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: opts.organizationId, userId },
      include: { organization: { select: { id: true, name: true } } },
    });
    if (membership) {
      return {
        userId,
        organizationId: membership.organizationId,
        organizationName: membership.organization.name,
        role: membership.role as WorkspaceRole,
        plan,
      };
    }
    // ownerId 는 멤버십과 별도로 OWNER 취급 (레거시 데이터 대비)
    const owned = await prisma.organization.findFirst({
      where: { id: opts.organizationId, ownerId: userId },
      select: { id: true, name: true },
    });
    if (owned) {
      return { userId, organizationId: owned.id, organizationName: owned.name, role: 'OWNER', plan };
    }
    throw new WorkspaceError('해당 조직에 대한 접근 권한이 없습니다.', 'NOT_MEMBER');
  }

  const membership = await prisma.organizationMember.findFirst({
    where: { userId },
    include: { organization: { select: { id: true, name: true } } },
    orderBy: { joinedAt: 'asc' },
  });
  if (membership) {
    return {
      userId,
      organizationId: membership.organizationId,
      organizationName: membership.organization.name,
      role: membership.role as WorkspaceRole,
      plan,
    };
  }
  const owned = await prisma.organization.findFirst({
    where: { ownerId: userId },
    select: { id: true, name: true },
    orderBy: { createdAt: 'asc' },
  });
  if (owned) {
    return { userId, organizationId: owned.id, organizationName: owned.name, role: 'OWNER', plan };
  }
  return { userId, organizationId: null, organizationName: null, role: 'PERSONAL', plan };
}

/** 사용자가 속한 조직 ID 목록(멤버 + 소유 조직). 자산 접근 범위 계산에 사용. */
export async function resolveUserOrgIds(userId: string): Promise<string[]> {
  const [memberships, owned] = await Promise.all([
    prisma.organizationMember.findMany({ where: { userId }, select: { organizationId: true } }),
    prisma.organization.findMany({ where: { ownerId: userId }, select: { id: true } }),
  ]);
  return Array.from(new Set([...memberships.map((m) => m.organizationId), ...owned.map((o) => o.id)]));
}

/**
 * 자산 단위 접근 판정. 조직 자산은 멤버십과 역할로, 개인 자산은 소유자만 허용한다.
 * - read: 조직 멤버(모든 역할) 또는 개인 소유자
 * - write: 조직 MEMBER+ 또는 개인 소유자
 * - delete: 조직 ADMIN/OWNER 또는 본인이 만든 조직 자산(MEMBER+), 개인 소유자
 */
export async function assertAssetAccess(
  userId: string,
  asset: { id: string; userId: string; organizationId?: string | null },
  action: 'read' | 'write' | 'delete' = 'read',
): Promise<void> {
  if (!asset.organizationId) {
    if (asset.userId !== userId) throw new WorkspaceError('자산에 접근할 권한이 없습니다.', 'NOT_FOUND');
    return;
  }
  const ctx = await resolveWorkspace(userId, { organizationId: asset.organizationId });
  if (action === 'write' && !canWrite(ctx)) {
    throw new WorkspaceError('자산을 수정할 권한이 없습니다.', 'NOT_MEMBER');
  }
  if (action === 'delete' && !(hasAtLeastRole(ctx, 'ADMIN') || (asset.userId === userId && canWrite(ctx)))) {
    throw new WorkspaceError('자산을 삭제할 권한이 없습니다.', 'NOT_MEMBER');
  }
}

/**
 * 조직 스코프 헬퍼 — userId-전용 모델(GapAnalysis, OperationManual 등)을 조직 멤버 범위로 조회할 때 사용.
 *
 * 반환값: 조직의 모든 userId 목록 (멤버 + 소유자). @throws WorkspaceError NOT_MEMBER/NOT_FOUND
 */
export async function resolveOrgMemberIds(userId: string, organizationId: string): Promise<string[]> {
  if (!organizationId || organizationId.length > 64) {
    throw new WorkspaceError('유효하지 않은 조직입니다.', 'NOT_FOUND');
  }
  // 멤버십 검증 (resolveWorkspace와 동일 기준)
  await resolveWorkspace(userId, { organizationId });

  const [org, members] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId }, select: { ownerId: true } }),
    prisma.organizationMember.findMany({ where: { organizationId }, select: { userId: true } }),
  ]);
  const ids = new Set<string>(members.map((m) => m.userId));
  if (org?.ownerId) ids.add(org.ownerId);
  return Array.from(ids);
}

/**
 * 조직 where 절 헬퍼 — organizationId 가 지정되면 멤버 전체 userId 목록을 userIdFilter로 반환,
 * 아니면 본인 userId만 반환. (개인 워크스페이스는 기존 동작과 동일)
 */
export async function resolveUserScope(
  userId: string,
  organizationId?: string | null,
): Promise<{ userIds: string[]; organizationId: string | null }> {
  if (!organizationId) {
    return { userIds: [userId], organizationId: null };
  }
  const memberIds = await resolveOrgMemberIds(userId, organizationId);
  return { userIds: memberIds, organizationId };
}

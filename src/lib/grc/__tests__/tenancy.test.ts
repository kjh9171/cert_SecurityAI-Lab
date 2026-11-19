/**
 * Phase 2 테넌시 가드 단위 테스트.
 * 순수 함수 + resolveWorkspace(mock prisma) 모두 검증.
 */

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: jest.fn() },
    organizationMember: { findFirst: jest.fn(), findMany: jest.fn() },
    organization: { findFirst: jest.fn(), findUnique: jest.fn() },
  },
}));

import prisma from '@/lib/prisma';
import {
  workspaceWhere,
  recordInWorkspace,
  hasAtLeastRole,
  canWrite,
  canAudit,
  resolveWorkspace,
  resolveOrgMemberIds,
  resolveUserScope,
  WorkspaceError,
} from '@/lib/grc/tenancy';

const mockedPrisma = prisma as unknown as {
  user: { findUnique: jest.Mock };
  organizationMember: { findFirst: jest.Mock; findMany: jest.Mock };
  organization: { findFirst: jest.Mock; findUnique: jest.Mock };
};

beforeEach(() => jest.clearAllMocks());

describe('workspaceWhere', () => {
  test('PERSONAL 워크스페이스는 본인+미연결 자산만', () => {
    expect(workspaceWhere({ userId: 'u1', organizationId: null })).toEqual({ userId: 'u1', organizationId: null });
  });

  test('ORG 워크스페이스는 조직 자산만', () => {
    expect(workspaceWhere({ userId: 'u1', organizationId: 'org1' })).toEqual({ organizationId: 'org1' });
  });
});

describe('recordInWorkspace', () => {
  test('PERSONAL: 본인 + organizationId null 인 레코드만 허용', () => {
    const ctx = { userId: 'u1', organizationId: null };
    expect(recordInWorkspace(ctx, { userId: 'u1', organizationId: null })).toBe(true);
    expect(recordInWorkspace(ctx, { userId: 'u2', organizationId: null })).toBe(false);
    expect(recordInWorkspace(ctx, { userId: 'u1', organizationId: 'org1' })).toBe(false);
  });

  test('ORG: 동일 조직 레코드만 허용', () => {
    const ctx = { userId: 'u1', organizationId: 'org1' };
    expect(recordInWorkspace(ctx, { organizationId: 'org1' })).toBe(true);
    expect(recordInWorkspace(ctx, { organizationId: 'org2' })).toBe(false);
    expect(recordInWorkspace(ctx, { organizationId: null })).toBe(false);
  });
});

describe('role helpers', () => {
  test('hasAtLeastRole 순서: OWNER > ADMIN > MEMBER > AUDITOR/VIEWER', () => {
    expect(hasAtLeastRole({ role: 'OWNER' }, 'MEMBER')).toBe(true);
    expect(hasAtLeastRole({ role: 'AUDITOR' }, 'MEMBER')).toBe(false);
    expect(hasAtLeastRole({ role: 'AUDITOR' }, 'AUDITOR')).toBe(true);
    expect(hasAtLeastRole({ role: 'PERSONAL' }, 'AUDITOR')).toBe(false);
  });

  test('canWrite: PERSONAL 또는 MEMBER 이상', () => {
    expect(canWrite({ role: 'PERSONAL' })).toBe(true);
    expect(canWrite({ role: 'MEMBER' })).toBe(true);
    expect(canWrite({ role: 'AUDITOR' })).toBe(false);
    expect(canWrite({ role: 'VIEWER' })).toBe(false);
  });

  test('canAudit: PERSONAL 또는 AUDITOR 이상', () => {
    expect(canAudit({ role: 'PERSONAL' })).toBe(true);
    expect(canAudit({ role: 'AUDITOR' })).toBe(true);
    expect(canAudit({ role: 'VIEWER' })).toBe(true); // VIEWER >= AUDITOR? 계획상 동일 레벨
  });
});

describe('resolveWorkspace', () => {
  test('명시한 orgId + 멤버십 → ORG 컨텍스트', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'PRO' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue({
      organizationId: 'org1',
      role: 'ADMIN',
      organization: { id: 'org1', name: 'ACME' },
    });
    const ctx = await resolveWorkspace('u1', { organizationId: 'org1' });
    expect(ctx).toMatchObject({ organizationId: 'org1', role: 'ADMIN', plan: 'PRO' });
    expect(mockedPrisma.organization.findFirst).not.toHaveBeenCalled();
  });

  test('명시한 orgId + 비멤버지만 소유자 → OWNER로 해석', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'FREE' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue(null);
    mockedPrisma.organization.findFirst.mockResolvedValue({ id: 'org1', name: 'ACME' });
    const ctx = await resolveWorkspace('u1', { organizationId: 'org1' });
    expect(ctx.role).toBe('OWNER');
    expect(ctx.organizationId).toBe('org1');
  });

  test('명시한 orgId + 권한 없음 → WorkspaceError(NOT_MEMBER)', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'FREE' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue(null);
    mockedPrisma.organization.findFirst.mockResolvedValue(null);
    await expect(resolveWorkspace('u1', { organizationId: 'orgX' })).rejects.toMatchObject({
      code: 'NOT_MEMBER',
    });
    await expect(resolveWorkspace('u1', { organizationId: 'orgX' })).rejects.toBeInstanceOf(WorkspaceError);
  });

  test('orgId 미지정 + 멤버십 있음 → 첫 조직 기본', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'PRO' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue({
      organizationId: 'org9',
      role: 'MEMBER',
      organization: { id: 'org9', name: '첫조직' },
    });
    const ctx = await resolveWorkspace('u1');
    expect(ctx.organizationId).toBe('org9');
    expect(ctx.role).toBe('MEMBER');
  });

  test('orgId 미지정 + 조직 없음 → PERSONAL', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'FREE' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue(null);
    mockedPrisma.organization.findFirst.mockResolvedValue(null);
    const ctx = await resolveWorkspace('u1');
    expect(ctx).toMatchObject({ organizationId: null, role: 'PERSONAL' });
  });
});

describe('resolveOrgMemberIds', () => {
  test('조직 멤버 + 소유자 id 목록을 반환한다', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'PRO' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue({
      organizationId: 'org1',
      role: 'MEMBER',
      organization: { id: 'org1', name: 'ACME' },
    });
    mockedPrisma.organizationMember.findMany.mockResolvedValue([{ userId: 'u1' }, { userId: 'u2' }]);
    mockedPrisma.organization.findUnique.mockResolvedValue({ ownerId: 'u9' });
    const ids = await resolveOrgMemberIds('u1', 'org1');
    expect(ids.sort()).toEqual(['u1', 'u2', 'u9']);
  });

  test('비멤버는 WorkspaceError를 던진다', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'FREE' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue(null);
    mockedPrisma.organization.findFirst.mockResolvedValue(null);
    await expect(resolveOrgMemberIds('uX', 'orgX')).rejects.toMatchObject({ code: 'NOT_MEMBER' });
  });
});

describe('resolveUserScope', () => {
  test('organizationId 없으면 본인만', async () => {
    expect(await resolveUserScope('u1')).toEqual({ userIds: ['u1'], organizationId: null });
  });

  test('organizationId 있으면 멤버 전체 + 소유자', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ plan: 'PRO' });
    mockedPrisma.organizationMember.findFirst.mockResolvedValue({
      organizationId: 'org1', role: 'MEMBER', organization: { id: 'org1', name: 'ACME' },
    });
    mockedPrisma.organizationMember.findMany.mockResolvedValue([{ userId: 'u1' }]);
    mockedPrisma.organization.findUnique.mockResolvedValue({ ownerId: 'u9' });
    const scope = await resolveUserScope('u1', 'org1');
    expect(scope.userIds.sort()).toEqual(['u1', 'u9']);
    expect(scope.organizationId).toBe('org1');
  });
});

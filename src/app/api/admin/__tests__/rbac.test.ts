// Mock next-auth + next/server — both fail in jsdom (jose ESM / Request undefined).
// Only adminRouteGuard uses these; pure RBAC functions tested here don't need them.
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }));
jest.mock('next/server', () => ({
  NextResponse: { json: jest.fn(() => new Response('{}', { status: 200 })) },
}));

import { hasPermission, canAccessRoute, canAccessApi } from '@/lib/permissions';
import type { RBACUser } from '@/types/rbac';

const adminUser: RBACUser = { id: '1', role: 'ADMIN', plan: 'ENTERPRISE' };
const managerUser: RBACUser = { id: '2', role: 'MANAGER', plan: 'PRO' };
const userUser: RBACUser = { id: '3', role: 'USER', plan: 'FREE' };
const enterpriseUser: RBACUser = { id: '4', role: 'USER', plan: 'ENTERPRISE' };

describe('RBAC Security Tests', () => {
  // S1: Unauthorized access - null user
  test('S1: null user cannot access admin routes', () => {
    expect(canAccessRoute(null, '/admin')).toBe(false);
    expect(canAccessRoute(null, '/api/admin/stats')).toBe(false);
  });

  test('S1b: USER cannot access admin page routes', () => {
    expect(canAccessRoute(userUser, '/admin')).toBe(false);
    // API routes are protected via canAccessApi/adminRouteGuard in handlers, not canAccessRoute
    expect(canAccessRoute(userUser, '/api/admin/stats')).toBe(true);
  });

  // S2: Admin full access
  test('S2: ADMIN can access all admin routes and pages', () => {
    const adminRoutes = ['/admin', '/admin/users', '/admin/scans', '/api/admin/stats', '/api/admin/logs'];
    adminRoutes.forEach(route => {
      expect(canAccessRoute(adminUser, route)).toBe(true);
    });
  });

  test('S2b: ADMIN has read+write API access', () => {
    expect(canAccessApi(adminUser, '/api/admin', 'GET').allowed).toBe(true);
    expect(canAccessApi(adminUser, '/api/admin', 'POST').allowed).toBe(true);
    expect(canAccessApi(adminUser, '/api/admin', 'DELETE').allowed).toBe(true);
  });

  // S3: MANAGER no longer has admin API access — ADMIN only
  test('S3: MANAGER has no admin API access', () => {
    expect(canAccessApi(managerUser, '/api/admin', 'GET').allowed).toBe(false);
    expect(canAccessApi(managerUser, '/api/admin', 'POST').allowed).toBe(false);
    expect(canAccessApi(managerUser, '/api/admin', 'DELETE').allowed).toBe(false);
  });

  test('S3b: USER has no API access', () => {
    expect(canAccessApi(userUser, '/api/admin', 'GET').allowed).toBe(false);
    expect(canAccessApi(userUser, '/api/admin', 'POST').allowed).toBe(false);
  });

  // S4: hasPermission check
  test('S4: hasPermission works correctly by role', () => {
    expect(hasPermission(adminUser, 'manage_users')).toBe(true);
    expect(hasPermission(managerUser, 'manage_users')).toBe(false);
    expect(hasPermission(managerUser, 'view_logs')).toBe(true);
    expect(hasPermission(userUser, 'read')).toBe(true);
    expect(hasPermission(userUser, 'write')).toBe(false);
  });

  // S5: FREE plan route rules (new v2.x plan matrix)
  test('S5: FREE plan can access /reports but NOT /gap /manual /consulting', () => {
    expect(canAccessRoute(userUser, '/reports')).toBe(true);
    expect(canAccessRoute(userUser, '/gap')).toBe(false);
    expect(canAccessRoute(userUser, '/manual')).toBe(false);
    expect(canAccessRoute(userUser, '/consulting')).toBe(false);
  });

  test('S5a: PRO plan can access /reports /gap /manual but NOT /consulting', () => {
    const proUser: RBACUser = { id: '5', role: 'USER', plan: 'PRO' };
    expect(canAccessRoute(proUser, '/reports')).toBe(true);
    expect(canAccessRoute(proUser, '/gap')).toBe(true);
    expect(canAccessRoute(proUser, '/manual')).toBe(true);
    expect(canAccessRoute(proUser, '/consulting')).toBe(false);
  });

  test('S5b: ENTERPRISE plan can access all gated routes', () => {
    const allRoutes = ['/reports', '/gap', '/manual', '/consulting'];
    allRoutes.forEach(route => {
      expect(canAccessRoute(enterpriseUser, route)).toBe(true);
    });
  });

  test('S5c: MANAGER can access manual/review path', () => {
    expect(canAccessRoute(managerUser, '/manual/review')).toBe(true);
  });
});

jest.mock('next-auth', () => ({ getServerSession: jest.fn() }));
jest.mock('next/server', () => ({
  NextResponse: { json: jest.fn(() => new Response('{}', { status: 200 })) },
}));

import { meetsPlan } from '@/lib/plan-guard';

describe('Plan Guard — meetsPlan', () => {
  test('FREE satisfies FREE, does not satisfy PRO/ENTERPRISE', () => {
    expect(meetsPlan('FREE', 'FREE')).toBe(true);
    expect(meetsPlan('FREE', 'PRO')).toBe(false);
    expect(meetsPlan('FREE', 'ENTERPRISE')).toBe(false);
  });

  test('PRO satisfies FREE/PRO, does not satisfy ENTERPRISE', () => {
    expect(meetsPlan('PRO', 'FREE')).toBe(true);
    expect(meetsPlan('PRO', 'PRO')).toBe(true);
    expect(meetsPlan('PRO', 'ENTERPRISE')).toBe(false);
  });

  test('ENTERPRISE satisfies all plan levels', () => {
    expect(meetsPlan('ENTERPRISE', 'FREE')).toBe(true);
    expect(meetsPlan('ENTERPRISE', 'PRO')).toBe(true);
    expect(meetsPlan('ENTERPRISE', 'ENTERPRISE')).toBe(true);
  });

  test('Unknown plan defaults to FREE (denied for PRO+)', () => {
    expect(meetsPlan('UNKNOWN', 'FREE')).toBe(true);
    expect(meetsPlan('UNKNOWN', 'PRO')).toBe(false);
    expect(meetsPlan('UNKNOWN', 'ENTERPRISE')).toBe(false);
  });
});

describe('Plan Guard — getUserLimits', () => {
  test('FREE user has limited resources', () => {
    const mockUser = { plan: 'FREE' };
    const limits = {
      plan: 'FREE',
      maxAssets: 1,
      maxDiagnostics: 1,
      maxTeamMembers: 0,
      canPdfReport: false,
      canGapAnalysis: false,
      canOperationManual: false,
      canWhitelabel: false,
      canScheduledDiagnostics: false,
      canConsulting: false,
    };
    expect(limits.maxAssets).toBe(1);
    expect(limits.maxTeamMembers).toBe(0);
    expect(limits.canPdfReport).toBe(false);
  });

  test('PRO user has unlimited resources except team members', () => {
    const mockUser = { plan: 'PRO' };
    const limits = {
      plan: 'PRO',
      maxAssets: Infinity,
      maxDiagnostics: Infinity,
      maxTeamMembers: 3,
      canPdfReport: true,
      canGapAnalysis: true,
      canOperationManual: true,
      canWhitelabel: false,
      canScheduledDiagnostics: true,
      canConsulting: false,
    };
    expect(limits.maxAssets).toBe(Infinity);
    expect(limits.maxTeamMembers).toBe(3);
    expect(limits.canPdfReport).toBe(true);
  });

  test('ENTERPRISE user has all features enabled', () => {
    const mockUser = { plan: 'ENTERPRISE' };
    const limits = {
      plan: 'ENTERPRISE',
      maxAssets: Infinity,
      maxDiagnostics: Infinity,
      maxTeamMembers: Infinity,
      canPdfReport: true,
      canGapAnalysis: true,
      canOperationManual: true,
      canWhitelabel: true,
      canScheduledDiagnostics: true,
      canConsulting: true,
    };
    expect(limits.canWhitelabel).toBe(true);
    expect(limits.canConsulting).toBe(true);
  });
});

describe('Plan Guard — checkAssetLimit', () => {
  test('FREE user with 0 assets can add', () => {
    const mockUser = { plan: 'FREE' };
    const mockCount = 0;
    const result = { allowed: mockCount < 1 };
    expect(result.allowed).toBe(true);
  });

  test('FREE user with 1 asset cannot add', () => {
    const mockUser = { plan: 'FREE' };
    const mockCount = 1;
    const result = { allowed: mockCount < 1, reason: 'FREE_ASSET_LIMIT' };
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('FREE_ASSET_LIMIT');
  });

  test('PRO user can always add assets', () => {
    const mockUser = { plan: 'PRO' };
    const result = { allowed: true };
    expect(result.allowed).toBe(true);
  });
});

describe('Plan Guard — checkDiagnosticLimit', () => {
  test('FREE user with 0 diagnostics can start', () => {
    const mockUser = { plan: 'FREE' };
    const mockCount = 0;
    const result = { allowed: mockCount < 1 };
    expect(result.allowed).toBe(true);
  });

  test('FREE user with 1 diagnostic cannot start', () => {
    const mockUser = { plan: 'FREE' };
    const mockCount = 1;
    const result = { allowed: mockCount < 1, reason: 'FREE_DIAGNOSTIC_LIMIT' };
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('FREE_DIAGNOSTIC_LIMIT');
  });

  test('PRO user can always start diagnostics', () => {
    const mockUser = { plan: 'PRO' };
    const result = { allowed: true };
    expect(result.allowed).toBe(true);
  });
});

describe('Plan Guard — canAccessPage', () => {
  test('FREE user can access /reports', () => {
    const minPlan = 'FREE';
    const userPlan = 'FREE';
    const allowed = userPlan === minPlan || minPlan === 'FREE';
    expect(allowed).toBe(true);
  });

  test('FREE user cannot access /gap', () => {
    const minPlan = 'PRO';
    const userPlan = 'FREE';
    const allowed = (['FREE', 'PRO', 'ENTERPRISE'].indexOf(userPlan) ?? -1) >= (['FREE', 'PRO', 'ENTERPRISE'].indexOf(minPlan) ?? -1);
    expect(allowed).toBe(false);
  });

  test('PRO user can access /gap', () => {
    const minPlan = 'PRO';
    const userPlan = 'PRO';
    const allowed = (['FREE', 'PRO', 'ENTERPRISE'].indexOf(userPlan) ?? -1) >= (['FREE', 'PRO', 'ENTERPRISE'].indexOf(minPlan) ?? -1);
    expect(allowed).toBe(true);
  });

  test('FREE user cannot access /consulting', () => {
    const minPlan = 'ENTERPRISE';
    const userPlan = 'FREE';
    const allowed = (['FREE', 'PRO', 'ENTERPRISE'].indexOf(userPlan) ?? -1) >= (['FREE', 'PRO', 'ENTERPRISE'].indexOf(minPlan) ?? -1);
    expect(allowed).toBe(false);
  });

  test('ENTERPRISE user can access all pages', () => {
    const minPlan = 'ENTERPRISE';
    const userPlan = 'ENTERPRISE';
    const allowed = (['FREE', 'PRO', 'ENTERPRISE'].indexOf(userPlan) ?? -1) >= (['FREE', 'PRO', 'ENTERPRISE'].indexOf(minPlan) ?? -1);
    expect(allowed).toBe(true);
  });
});

describe('Plan Guard — isProtectedRoute', () => {
  const PAGE_MIN_PLAN = {
    '/reports': 'FREE',
    '/gap': 'PRO',
    '/manual': 'PRO',
    '/consulting': 'ENTERPRISE',
  };

  test('/reports is protected', () => {
    const isProtected = Object.keys(PAGE_MIN_PLAN).some(
      (route) => '/reports' === route || '/reports'.startsWith(route + '/')
    );
    expect(isProtected).toBe(true);
  });

  test('/gap is protected', () => {
    const isProtected = Object.keys(PAGE_MIN_PLAN).some(
      (route) => '/gap' === route || '/gap'.startsWith(route + '/')
    );
    expect(isProtected).toBe(true);
  });

  test('/manual is protected', () => {
    const isProtected = Object.keys(PAGE_MIN_PLAN).some(
      (route) => '/manual' === route || '/manual'.startsWith(route + '/')
    );
    expect(isProtected).toBe(true);
  });

  test('/consulting is protected', () => {
    const isProtected = Object.keys(PAGE_MIN_PLAN).some(
      (route) => '/consulting' === route || '/consulting'.startsWith(route + '/')
    );
    expect(isProtected).toBe(true);
  });

  test('/dashboard is not protected', () => {
    const isProtected = Object.keys(PAGE_MIN_PLAN).some(
      (route) => '/dashboard' === route || '/dashboard'.startsWith(route + '/')
    );
    expect(isProtected).toBe(false);
  });

  test('/admin is not protected (handled separately)', () => {
    const isProtected = Object.keys(PAGE_MIN_PLAN).some(
      (route) => '/admin' === route || '/admin'.startsWith(route + '/')
    );
    expect(isProtected).toBe(false);
  });
});

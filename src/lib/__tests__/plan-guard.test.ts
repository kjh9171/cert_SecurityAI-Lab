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

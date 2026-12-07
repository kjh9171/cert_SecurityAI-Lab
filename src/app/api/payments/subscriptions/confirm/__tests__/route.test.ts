// Mock next-auth + next/server + prisma + paypal
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }));
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, init?: { status?: number }) => {
      const res = { status: init?.status ?? 200, json: async () => body, __body: body };
      return res;
    }),
  },
}));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    subscription: { findFirst: jest.fn(), update: jest.fn() },
    user: { update: jest.fn() },
  },
}));
jest.mock('@/lib/paypal', () => ({
  verifyCapture: jest.fn(),
}));
jest.mock('@/lib/notifications', () => ({
  createNotification: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/exchange-rate', () => ({
  getKrwPerUsd: jest.fn(() => Promise.resolve(1380)),
}));

import { getServerSession } from 'next-auth';
import prisma from '@/lib/prisma';
import { verifyCapture } from '@/lib/paypal';
import { POST } from '../route';

function mockReq(body: unknown): Request {
  return { json: async () => body } as unknown as Request;
}

describe('Subscriptions Confirm Route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns 401 when not authenticated', async () => {
    (getServerSession as jest.Mock).mockResolvedValue(null);
    const req = mockReq({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  test('returns 404 when no pending subscription', async () => {
    (getServerSession as jest.Mock).mockResolvedValue({ user: { id: 'user-1' } });
    (prisma.subscription.findFirst as jest.Mock).mockResolvedValue(null);
    const req = mockReq({});
    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  test('returns 200 when subscription already completed', async () => {
    (getServerSession as jest.Mock).mockResolvedValue({ user: { id: 'user-1' } });
    (prisma.subscription.findFirst as jest.Mock).mockResolvedValue({
      id: 'sub-1', userId: 'user-1', plan: 'PRO', paymentStatus: 'completed', paymentId: 'TXN-123',
    });
    const req = mockReq({});
    const res = await POST(req);
    expect(res.status).toBe(200);
  });

  test('returns 400 when no payment ID available', async () => {
    (getServerSession as jest.Mock).mockResolvedValue({ user: { id: 'user-1' } });
    (prisma.subscription.findFirst as jest.Mock).mockResolvedValue({
      id: 'sub-1', userId: 'user-1', plan: 'PRO', paymentStatus: 'pending', paymentId: null,
    });
    const req = mockReq({});
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  test('returns 422 when payment not verified', async () => {
    (getServerSession as jest.Mock).mockResolvedValue({ user: { id: 'user-1' } });
    (prisma.subscription.findFirst as jest.Mock).mockResolvedValue({
      id: 'sub-1', userId: 'user-1', plan: 'PRO', paymentStatus: 'pending', paymentId: 'TXN-123',
    });
    (verifyCapture as jest.Mock).mockResolvedValue({ verified: false, reason: 'NOT_COMPLETED' });
    const req = mockReq({});
    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  test('activates plan on successful verification', async () => {
    (getServerSession as jest.Mock).mockResolvedValue({ user: { id: 'user-1' } });
    (prisma.subscription.findFirst as jest.Mock).mockResolvedValue({
      id: 'sub-1', userId: 'user-1', plan: 'PRO', paymentStatus: 'pending', paymentId: 'TXN-123',
    });
    (verifyCapture as jest.Mock).mockResolvedValue({ verified: true, amount: 49, currency: 'USD', status: 'COMPLETED' });
    (prisma.subscription.update as jest.Mock).mockResolvedValue({ id: 'sub-1', plan: 'PRO', paymentStatus: 'completed' });
    (prisma.user.update as jest.Mock).mockResolvedValue({ id: 'user-1', plan: 'PRO' });

    const req = mockReq({});
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(prisma.subscription.update).toHaveBeenCalled();
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { plan: 'PRO' } })
    );
  });
});

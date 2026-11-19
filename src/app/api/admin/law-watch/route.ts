import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';
import { checkLawUpdates } from '@/lib/grc/law-watch';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * GET /api/admin/law-watch — 최근 감시 상태 반환
 * POST /api/admin/law-watch — 즉시 점검 실행 (관리자)
 */
export async function GET() {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const flag = await prisma.featureFlag.findUnique({ where: { key: 'law_watch.state' } });
    return NextResponse.json({
      key: 'law_watch.state',
      lastHash: flag?.value ?? null,
      updatedAt: flag?.updatedAt ?? null,
    });
  } catch (error) {
    console.error('law-watch GET failed:', error);
    return NextResponse.json({ message: '상태 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST() {
  const guard = await adminRouteGuard('POST');
  if (!guard.allowed) return guard.response!;

  try {
    const result = await checkLawUpdates();
    return NextResponse.json(result);
  } catch (error) {
    console.error('law-watch POST failed:', error);
    return NextResponse.json({ message: '법령 감시 점검 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

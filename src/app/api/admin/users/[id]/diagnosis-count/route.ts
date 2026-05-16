import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { maxDiagnosisCount, resetCount } = body;

    const updateData: Record<string, any> = {
      maxDiagnosisCount: maxDiagnosisCount || 1,
    };

    if (resetCount) {
      updateData.diagnosisCount = 0;
      updateData.diagnosisResetAt = new Date();
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      select: {
        diagnosisCount: true,
        maxDiagnosisCount: true,
        diagnosisResetAt: true,
      },
      data: updateData,
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error('Failed to update diagnosis count:', error);
    return NextResponse.json({ error: '진단 횟수 수정 실패' }, { status: 500 });
  }
}
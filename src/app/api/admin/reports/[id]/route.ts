import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const report = await prisma.auditReport.findUnique({
      where: { id: params.id },
    });

    if (!report) {
      return NextResponse.json({ error: '진단 기록을 찾을 수 없습니다' }, { status: 404 });
    }

    await prisma.auditReport.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete report:', error);
    return NextResponse.json({ error: '진단 기록 삭제 실패' }, { status: 500 });
  }
}
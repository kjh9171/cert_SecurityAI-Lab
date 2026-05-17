import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// 관리자: 진단 보고서 삭제
export async function DELETE(
  request: NextRequest,
  params: Promise<{ id: string }>
) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { id } = await params;

    await prisma.auditReport.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('진단 보고서 삭제 오류:', error);
    return NextResponse.json(
      { error: '진단 보고서 삭제 실패' },
      { status: 500 }
    );
  }
}

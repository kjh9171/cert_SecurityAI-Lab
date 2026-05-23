import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { ids } = body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ 
      message: '삭제할 항목 ID 목록이 필요합니다.' 
    }, { status: 400 });
  }

  try {
    // Delete multiple compliance items
    const deletedCount = await prisma.complianceItem.deleteMany({
      where: { id: { in: ids } },
    });

    return NextResponse.json({ 
      message: `${deletedCount.count}개의 통제항목이 삭제되었습니다.`,
      deletedCount: deletedCount.count,
    });
  } catch (error) {
    return NextResponse.json({ 
      message: '대량 삭제 중 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}
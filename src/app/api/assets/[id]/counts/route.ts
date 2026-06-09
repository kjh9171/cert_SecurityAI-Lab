import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증 필요' }, { status: 401 });
    }

    const { id } = params;
    const asset = await prisma.asset.findFirst({
      where: { id, userId: session.user.id },
      include: {
        _count: {
          select: { diagnostics: true, reports: true, scanScripts: true },
        },
      },
    });

    if (!asset) {
      return NextResponse.json({ message: '자산을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json({
      diagnostics: asset._count.diagnostics,
      reports: asset._count.reports,
      scanScripts: asset._count.scanScripts,
    });
  } catch (error) {
    console.error('[Asset Counts Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

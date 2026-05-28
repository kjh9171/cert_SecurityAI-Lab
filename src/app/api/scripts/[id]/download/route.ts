import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id } = params;

  try {
    const script = await prisma.scanScript.findFirst({
      where: { id, isActive: true },
      include: { checkItems: true },
    });

    if (!script) {
      return NextResponse.json(
        { message: '스크립트를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      script,
      downloadUrl: `/api/scripts/${id}/file`,
    });
  } catch (error) {
    console.error('Script download error:', error);
    return NextResponse.json(
      { message: '스크립트를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

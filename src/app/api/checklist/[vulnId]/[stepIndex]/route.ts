import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

type RouteParams = { vulnId: string; stepIndex: string };

async function resolveParams(params: RouteParams | Promise<RouteParams>) {
  return await Promise.resolve(params);
}

export async function PATCH(req: Request, ctx: { params: RouteParams | Promise<RouteParams> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { vulnId, stepIndex } = await resolveParams(ctx.params);
    const idx = Number.parseInt(stepIndex, 10);
    if (!vulnId || Number.isNaN(idx)) {
      return NextResponse.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    }

    const body = await req.json().catch(() => ({} as { completed?: boolean }));
    const completed = Boolean(body.completed);

    // 소유권 확인: 해당 취약점이 로그인 사용자 스캔 소속인지 검증
    const vuln = await prisma.vulnerability.findUnique({
      where: { id: vulnId },
      select: { id: true, scanUploadId: true },
    });
    if (!vuln) {
      return NextResponse.json({ message: '체크리스트 항목을 찾을 수 없습니다.' }, { status: 404 });
    }
    const ownedScan = await prisma.scanUpload.findFirst({
      where: { id: vuln.scanUploadId, userId: session.user.id },
      select: { id: true },
    });
    if (!ownedScan) {
      return NextResponse.json({ message: '체크리스트 항목을 찾을 수 없습니다.' }, { status: 404 });
    }

    const updated = await prisma.checklist.updateMany({
      where: { vulnerabilityId: vulnId, stepIndex: idx },
      data: {
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json({ message: '업데이트할 체크리스트 단계가 없습니다.' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { message: '업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

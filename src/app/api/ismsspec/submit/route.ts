import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';
import { notifySpecSubmitted } from '@/lib/notifications';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { controlId } = body;

    if (!controlId) {
      return NextResponse.json({ message: '통제항목 코드(controlId)는 필수입니다.' }, { status: 400 });
    }

    // Get the latest version of this spec
    const latestSpec = await prisma.iSMSSpec.findFirst({
      where: { userId: session.user.id, controlId },
      orderBy: { version: 'desc' },
      include: { control: { select: { title: true } } },
    });

    if (!latestSpec) {
      return NextResponse.json({ message: '제출할 명세서가 없습니다. 먼저 저장해주세요.' }, { status: 400 });
    }

    if (latestSpec.status !== 'draft') {
      return NextResponse.json({ message: `현재 상태(${latestSpec.status})에서는 검토 요청할 수 없습니다.` }, { status: 400 });
    }

    // Update status to submitted
    const updated = await prisma.iSMSSpec.update({
      where: { id: latestSpec.id },
      data: { status: 'submitted' },
    });

    // Notify user
    await notifySpecSubmitted(session.user.id, controlId, latestSpec.control.title);

    // Notify all admins
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: 'spec_submitted',
        title: '📋 운영명세서 검토 요청',
        message: `${session.user.email || '사용자'}님이 ${latestSpec.control.title} 항목의 검토를 요청했습니다.`,
        link: `/admin/isms-specs?controlId=${controlId}`,
      });
    }

    return NextResponse.json({ spec: updated });
  } catch (error) {
    return NextResponse.json({
      message: '검토 요청 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

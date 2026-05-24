import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { notifySpecApproved, notifySpecRejected } from '@/lib/notifications';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const manuals = await prisma.operationManual.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, company: true } },
        approver: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ manuals });
  } catch (error) {
    console.error('[Admin ISMS Specs Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const { id, status, adminComment } = await req.json();

    if (!id || !status) {
      return NextResponse.json({ message: 'ID와 상태값이 필요합니다.' }, { status: 400 });
    }

    if (!['published', 'draft'].includes(status)) {
      return NextResponse.json({ message: '유효하지 않은 상태값입니다.' }, { status: 400 });
    }

    const manual = await prisma.operationManual.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!manual) {
      return NextResponse.json({ message: '운영명세서를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Update the manual status (with approval/signature info)
    const updateData: Record<string, unknown> = {
      status,
    };
    if (status === 'published') {
      updateData.approvedBy = session.user.name || session.user.email;
      updateData.approvedById = session.user.id;
      updateData.approvedAt = new Date();
      updateData.signature = `${session.user.name || session.user.email} (서명)`;
    } else if (status === 'draft') {
      updateData.rejectReason = adminComment || '검토 결과 반려';
    }

    const updated = await prisma.operationManual.update({
      where: { id },
      data: updateData,
    });

    // Send notification
    const controlName = manual.title;
    if (status === 'published') {
      await notifySpecApproved(manual.userId, id, controlName);
    } else {
      await notifySpecRejected(manual.userId, id, controlName, adminComment || '검토 결과 반려');
    }

    // Create activity log
    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        type: 'ADMIN_ACTION',
        action: status === 'published' ? '운영명세서 승인' : '운영명세서 반려',
        target: `manual:${id}`,
      },
    });

    return NextResponse.json({ manual: updated });
  } catch (error) {
    console.error('[Admin ISMS Review Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

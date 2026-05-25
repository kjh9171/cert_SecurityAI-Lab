import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { notifySpecApproved, notifySpecRejected } from '@/lib/notifications';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자만 검토를 수행할 수 있습니다.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { specId, result, comment } = body;

    if (!specId || !result) {
      return NextResponse.json({ message: 'specId와 result는 필수입니다.' }, { status: 400 });
    }

    if (!['approved', 'conditional', 'rejected'].includes(result)) {
      return NextResponse.json({ message: 'result는 approved/conditional/rejected 중 하나여야 합니다.' }, { status: 400 });
    }

    const spec = await prisma.iSMSSpec.findUnique({
      where: { id: specId },
      include: { control: { select: { title: true, domain: true, area: true } }, user: { select: { id: true } } },
    });

    if (!spec) {
      return NextResponse.json({ message: '명세서를 찾을 수 없습니다.' }, { status: 404 });
    }

    if (spec.status !== 'submitted' && spec.status !== 'reviewing') {
      return NextResponse.json({ message: `현재 상태(${spec.status})에서는 검토할 수 없습니다.` }, { status: 400 });
    }

    const newStatus = result === 'approved' ? 'approved' : result === 'conditional' ? 'approved' : 'rejected';
    const newComplianceStatus = result === 'approved' ? 'compliant' : result === 'conditional' ? 'partial' : 'non_compliant';

    const updated = await prisma.iSMSSpec.update({
      where: { id: specId },
      data: {
        status: newStatus,
        complianceStatus: newComplianceStatus,
        adminComment: comment || null,
        reviewerId: session.user.id,
        reviewedAt: new Date(),
      },
    });

    // Notify the spec owner
    if (result === 'approved') {
      await notifySpecApproved(spec.user.id, spec.controlId, spec.control.title);
    } else {
      await notifySpecRejected(spec.user.id, spec.controlId, spec.control.title, comment || '사유가 명시되지 않음');
    }

    // If approved, also update the corresponding OperationManual if it exists
    if (result === 'approved') {
      await prisma.operationManual.updateMany({
        where: {
          userId: spec.user.id,
          domain: spec.control.domain,
          area: spec.control.area,
          status: 'submitted',
        },
        data: {
          status: 'approved',
          approvedBy: session.user.name || session.user.email || 'Admin',
          approvedById: session.user.id,
          approvedAt: new Date(),
        },
      });
    }

    return NextResponse.json({ spec: updated });
  } catch (error) {
    return NextResponse.json({
      message: '검토 처리 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

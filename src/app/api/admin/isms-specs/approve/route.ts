import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

interface RequestBody {
  id: string;
  approvalComment?: string;
  nextReviewDate?: string;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  // Check if user is security officer (not just admin)
  if (!session?.user?.id || !session.user.isSecurityOfficer) {
    return NextResponse.json(
      { message: '보안 오퍼서 권한이 필요합니다.', error: 'UNAUTHORIZED' },
      { status: 403 }
    );
  }

  try {
    const body: RequestBody = await req.json();

    if (!body.id) {
      return NextResponse.json(
        { message: 'ISMSSpec ID 가 필요합니다.' },
        { status: 400 }
      );
    }

    // Validate nextReviewDate format if provided
    let parsedNextReviewDate: Date | undefined;
    if (body.nextReviewDate) {
      const date = new Date(body.nextReviewDate);
      if (isNaN(date.getTime())) {
        return NextResponse.json(
          { message: '다음 검토 날짜는 유효한 날짜 형식이어야 합니다.' },
          { status: 400 }
        );
      }
      parsedNextReviewDate = date;
    }

    // Find the ISMSSpec record
    const spec = await prisma.iSMSSpec.findUnique({
      where: { id: body.id },
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    if (!spec) {
      return NextResponse.json(
        { message: 'ISMSSpec 을 (를) 찾을 수 없습니다.', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: Record<string, unknown> = {};

    // Update review cycle dates
    if (parsedNextReviewDate) {
      updateData.lastReviewDate = new Date();
      updateData.nextReviewDate = parsedNextReviewDate;
      
      // Calculate review cycle duration in days for display
      const msPerDay = 24 * 60 * 60 * 1000;
      const cycleDays = Math.floor(
        (parsedNextReviewDate.getTime() - new Date().getTime()) / msPerDay
      );
      updateData.reviewCycle = `${cycleDays}일`;
    }

    // Add approval metadata if comment provided
    if (body.approvalComment) {
      updateData.adminComment = body.approvalComment;
    }

    // Update the ISMSSpec record
    const updatedSpec = await prisma.iSMSSpec.update({
      where: { id: body.id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    // Record approval in audit trail (ActivityLog)
    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        type: 'ADMIN_ACTION',
        action: `ISMSSpec 승인 (${body.id})`,
        target: `ismsspec:${body.id}`,
      },
    });

    return NextResponse.json({
      success: true,
      spec: updatedSpec,
    });
  } catch (error) {
    console.error('[ISMS Approve Error]', error);

    // Generic server error
    return NextResponse.json(
      { message: '서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 진단보고서 결재 API
 * GET /api/diagnose/[id]/approval - 결재 상태 조회
 * POST /api/diagnose/[id]/approval - 결재 요청/승인/반려
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logActivity } from '@/lib/activity-logger';

const APPROVAL_STEPS = [
  { step: 'SECURITY_OFFICER', stepOrder: 1, label: '정보보호담당자' },
  { step: 'SECURITY_MANAGER', stepOrder: 2, label: '정보보호책임자 (팀장)' },
  { step: 'CISO', stepOrder: 3, label: '정보보호최고책임자 (CISO)' },
  { step: 'CEO', stepOrder: 4, label: '대표이사' },
];

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const approvals = await prisma.reportApproval.findMany({
      where: { diagnosisId: params.id },
      orderBy: { stepOrder: 'asc' },
    });

    const diagnosis = await prisma.serverDiagnosis.findUnique({
      where: { id: params.id },
      select: { userId: true, hostname: true },
    });

    if (!diagnosis) {
      return NextResponse.json({ error: '진단보고서를 찾을 수 없습니다.' }, { status: 404 });
    }

    const approvalMap: any = {};
    for (const stepInfo of APPROVAL_STEPS) {
      const existing = approvals.find(a => a.step === stepInfo.step);
      approvalMap[stepInfo.step] = existing || {
        step: stepInfo.step,
        stepOrder: stepInfo.stepOrder,
        label: stepInfo.label,
        status: 'PENDING',
        approverName: null,
        comment: null,
        approvedAt: null,
      };
    }

    const overallStatus = getOverallStatus(approvals);

    return NextResponse.json({
      approvals: approvalMap,
      overallStatus,
      diagnosis: {
        id: params.id,
        hostname: diagnosis.hostname,
      },
    });

  } catch (error) {
    console.error('Approval fetch error:', error);
    return NextResponse.json(
      { error: '결재 상태 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await request.json();
    const { action, step, comment } = body;

    const diagnosis = await prisma.serverDiagnosis.findUnique({
      where: { id: params.id },
      include: { approvals: { orderBy: { stepOrder: 'asc' } } },
    });

    if (!diagnosis) {
      return NextResponse.json({ error: '진단보고서를 찾을 수 없습니다.' }, { status: 404 });
    }

    if (action === 'request') {
      const existingApprovals = await prisma.reportApproval.findMany({
        where: { diagnosisId: params.id },
      });

      if (existingApprovals.length > 0) {
        return NextResponse.json({ error: '이미 결재가 요청되었습니다.' }, { status: 400 });
      }

      const approvals = await Promise.all(
        APPROVAL_STEPS.map(stepInfo =>
          prisma.reportApproval.create({
            data: {
              diagnosisId: params.id,
              step: stepInfo.step as any,
              stepOrder: stepInfo.stepOrder,
              approverRole: stepInfo.label,
            },
          })
        )
      );

      await logActivity({
        userId: session.user.id,
        userName: session.user.name || undefined,
        userEmail: session.user.email || undefined,
        actionType: 'Approval_Request',
        targetResource: `/api/diagnose/${params.id}/approval`,
        method: 'POST',
        targetId: params.id,
        metadata: { hostname: diagnosis.hostname },
      });

      return NextResponse.json({ success: true, approvals });
    }

    if (action === 'approve' || action === 'reject') {
      const approval = await prisma.reportApproval.findUnique({
        where: {
          diagnosisId_step: {
            diagnosisId: params.id,
            step: step,
          },
        },
      });

      if (!approval) {
        return NextResponse.json({ error: '결재 단계를 찾을 수 없습니다.' }, { status: 404 });
      }

      if (approval.status !== 'PENDING') {
        return NextResponse.json({ error: '이미 처리된 결재입니다.' }, { status: 400 });
      }

      const prevSteps = APPROVAL_STEPS.filter(s => s.stepOrder < approval.stepOrder);
      for (const prevStep of prevSteps) {
        const prevApproval = await prisma.reportApproval.findUnique({
          where: {
            diagnosisId_step: {
              diagnosisId: params.id,
              step: prevStep.step as any,
            },
          },
        });
        if (prevApproval && prevApproval.status !== 'APPROVED') {
          return NextResponse.json({ error: '이전 단계 결재가 완료되지 않았습니다.' }, { status: 400 });
        }
      }

      const updated = await prisma.reportApproval.update({
        where: {
          diagnosisId_step: {
            diagnosisId: params.id,
            step: step as any,
          },
        },
        data: {
          status: action === 'approve' ? 'APPROVED' : 'REJECTED',
          approverId: session.user.id,
          approverName: session.user.name,
          comment: comment || null,
          approvedAt: new Date(),
        },
      });

      await logActivity({
        userId: session.user.id,
        userName: session.user.name || undefined,
        userEmail: session.user.email || undefined,
        actionType: action === 'approve' ? 'Approval_Approve' : 'Approval_Reject',
        targetResource: `/api/diagnose/${params.id}/approval`,
        method: 'POST',
        targetId: params.id,
        metadata: { step, comment },
      });

      return NextResponse.json({ success: true, approval: updated });
    }

    return NextResponse.json({ error: '유효하지 않은 액션입니다.' }, { status: 400 });

  } catch (error) {
    console.error('Approval action error:', error);
    return NextResponse.json(
      { error: '결재 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

function getOverallStatus(approvals: any[]): string {
  if (approvals.length === 0) return 'NOT_REQUESTED';
  
  const hasRejected = approvals.some(a => a.status === 'REJECTED');
  if (hasRejected) return 'REJECTED';
  
  const allApproved = approvals.every(a => a.status === 'APPROVED');
  if (allApproved) return 'COMPLETED';
  
  const currentStep = approvals.find(a => a.status === 'PENDING');
  if (currentStep) return `PENDING_${currentStep.step}`;
  
  return 'IN_PROGRESS';
}

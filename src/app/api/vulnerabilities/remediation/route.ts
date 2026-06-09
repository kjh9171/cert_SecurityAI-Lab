import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';
import { logActivity } from '@/lib/activity';
import { sanitizeObject, sanitizeText } from '@/lib/sanitize';

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!meetsPlan(session.user.plan, 'PRO')) {
      return NextResponse.json({ message: 'Pro 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
    }

    const body = await req.json();
    const sanitizedBody = sanitizeObject(body);
    const { vulnerabilityId, remediationStatus, remediationNote } = sanitizedBody;

    if (!vulnerabilityId || !remediationStatus) {
      return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
    }

    const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'ACCEPTED_RISK', 'MITIGATED'];
    if (!validStatuses.includes(remediationStatus)) {
      return NextResponse.json({ message: '유효하지 않은 조치 상태입니다.' }, { status: 400 });
    }

    // Verify vulnerability exists and user has access
    const vulnerability = await prisma.vulnerability.findUnique({
      where: { id: vulnerabilityId },
    });

    if (!vulnerability) {
      return NextResponse.json({ message: '취약점을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Check if user owns this vulnerability (through scan upload)
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: vulnerability.scanUploadId },
      select: { userId: true },
    });

    if (!scanUpload || (scanUpload.userId !== session.user.id && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ message: '권한이 없습니다.' }, { status: 403 });
    }

    const updateData: Record<string, unknown> = {
      remediationStatus,
      remediationNote: sanitizeText(remediationNote) || null,
    };

    // Set remediatedAt and remediatedBy when status changes to COMPLETED
    if (remediationStatus === 'COMPLETED') {
      updateData.remediatedAt = new Date();
      updateData.remediatedBy = session.user.name || session.user.email;
    }

    const updatedVulnerability = await prisma.vulnerability.update({
      where: { id: vulnerabilityId },
      data: updateData,
    });

    await logActivity({
      userId: session.user.id,
      type: 'ADMIN_ACTION',
      action: '취약점 조치 상태 변경',
      target: `${vulnerability.title} (${vulnerabilityId}) -> ${remediationStatus}`,
    });

    return NextResponse.json({ vulnerability: updatedVulnerability });
  } catch (error) {
    console.error('[Vulnerability Remediation Error]', error);
    return NextResponse.json({ message: '조치 상태 업데이트 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!meetsPlan(session.user.plan, 'PRO')) {
      return NextResponse.json({ message: 'Pro 플랜 이상에서만 이용 가능한 기능입니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const scanUploadId = searchParams.get('scanUploadId');
    const remediationStatus = searchParams.get('remediationStatus');

    if (!scanUploadId) {
      return NextResponse.json({ message: 'scanUploadId가 필요합니다.' }, { status: 400 });
    }

    // Verify user owns the scan upload
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: scanUploadId },
      select: { userId: true },
    });

    if (!scanUpload || (scanUpload.userId !== session.user.id && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ message: '권한이 없습니다.' }, { status: 403 });
    }

    const where: Record<string, unknown> = { scanUploadId };
    if (remediationStatus) {
      where.remediationStatus = remediationStatus;
    }

    const vulnerabilities = await prisma.vulnerability.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ vulnerabilities });
  } catch (error) {
    console.error('[Vulnerability Remediation GET Error]', error);
    return NextResponse.json({ message: '조치 상태 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
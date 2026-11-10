import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { generateUnifiedReport } from '@/lib/services/report-generator';
import { requirePlan } from '@/lib/plan-guard';

const reportInclude = {
  asset: { select: { name: true, type: true, address: true } },
  user: { select: { id: true, name: true, email: true } },
  approvedBy: { select: { id: true, name: true, email: true } },
  lastModifiedBy: { select: { id: true, name: true, email: true } },
};

/**
 * GET /api/reports
 * 보고서 목록 또는 특정 보고서 상세 조회.
 * includeDetails=true 시 content JSON을 파싱하여 반환.
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const assetId = searchParams.get('assetId');
  const id = searchParams.get('id');
  const includeDetails = searchParams.get('includeDetails') === 'true';
  const limitParam = searchParams.get('limit');

  if (id) {
    const report = await prisma.report.findFirst({
      where: { id, userId: session.user.id },
      include: reportInclude,
    });
    if (!report) {
      return NextResponse.json({ message: '보고서를 찾을 수 없습니다.' }, { status: 404 });
    }
    if (includeDetails) {
      let parsedContent = null;
      try { parsedContent = JSON.parse(report.content); }
      catch { parsedContent = { raw: report.content }; }
      return NextResponse.json({ report: { ...report, parsedContent } });
    }
    return NextResponse.json({ report });
  }

  const where: Record<string, unknown> = { userId: session.user.id };
  if (assetId) where.assetId = assetId;

  const take = limitParam ? parseInt(limitParam, 10) : undefined;
  const reports = await prisma.report.findMany({
    where,
    include: reportInclude,
    orderBy: { createdAt: 'desc' },
    ...(take && take > 0 ? { take } : {}),
  });

  if (includeDetails) {
    const reportsWithParsed = reports.map(report => {
      let parsedContent = null;
      try { parsedContent = JSON.parse(report.content); }
      catch { parsedContent = null; }
      return { ...report, parsedContent };
    });
    return NextResponse.json({ reports: reportsWithParsed });
  }

  return NextResponse.json({ reports });
}

/**
 * POST /api/reports
 * 새 보고서 생성. userId가 자동으로 creator로 설정됨.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const body = await req.json();
  const { title, type, content, assetId, status, version, diagnosticId, scanUploadId, assetType: bodyAssetType } = body;

  if (diagnosticId) {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id: diagnosticId, userId: session.user.id },
      include: { asset: { select: { name: true, type: true, address: true } } },
    });
    if (!diagnostic) {
      return NextResponse.json({ message: '진단 정보를 찾을 수 없습니다.' }, { status: 404 });
    }
    const unifiedReport = await generateUnifiedReport({
      diagnosticId,
      targetName: diagnostic.asset?.name || diagnostic.hostname || diagnostic.ipAddress,
      assetType: bodyAssetType || diagnostic.asset?.type || 'SERVER',
      assetAddress: diagnostic.asset?.address || diagnostic.ipAddress,
    });
    const reportContent = JSON.stringify(unifiedReport);
    const report = await prisma.report.create({
      data: {
        userId: session.user.id,
        assetId: assetId || diagnostic.assetId || null,
        title: title || unifiedReport.title,
        type: type || 'vulnerability_assessment',
        content: reportContent,
        status: status || 'draft',
        version: version || '1.0',
      },
      include: reportInclude,
    });
    return NextResponse.json({
      report: { ...report, parsedContent: unifiedReport },
      message: '통합 취약점 진단 결과 보고서가 생성되었습니다.',
    });
  }

  if (scanUploadId) {
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: scanUploadId, userId: session.user.id },
    });
    if (!scanUpload) {
      return NextResponse.json({ message: '스캔 데이터를 찾을 수 없습니다.' }, { status: 404 });
    }
    const unifiedReport = await generateUnifiedReport({
      scanUploadId,
      targetName: title || scanUpload.originalName,
      assetType: bodyAssetType || 'SERVER',
      assetAddress: '',
    });
    const reportContent = JSON.stringify(unifiedReport);
    const report = await prisma.report.create({
      data: {
        userId: session.user.id,
        assetId: assetId || scanUpload.assetId || null,
        title: title || unifiedReport.title,
        type: type || 'unified_assessment',
        content: reportContent,
        status: status || 'draft',
        version: version || '1.0',
      },
      include: reportInclude,
    });
    return NextResponse.json({
      report: { ...report, parsedContent: unifiedReport },
      message: '스캔 기반 통합 보고서가 생성되었습니다.',
    });
  }

  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용이 필요합니다.' }, { status: 400 });
  }

  const report = await prisma.report.create({
    data: {
      userId: session.user.id,
      title,
      type: type || 'summary',
      content,
      assetId: assetId || null,
      status: status || 'draft',
      version: version || '1.0',
    },
    include: reportInclude,
  });

  return NextResponse.json({ report });
}

/**
 * PATCH /api/reports?id=X
 * 보고서 수정 및 상태 변경.
 * - status를 'published'로 변경 → approvedBy/approvedAt 자동 기록
 * - 그 외 필드 수정 → lastModifiedBy 자동 기록
 */
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ message: '보고서 ID가 필요합니다.' }, { status: 400 });

  const existing = await prisma.report.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ message: '보고서를 찾을 수 없거나 권한이 없습니다.' }, { status: 404 });
  }

  const body = await req.json();
  const { title, type, content, assetId, version, approvalComment } = body;
  const newStatus = body.status;

  const updateData: Record<string, unknown> = {};

  if (title !== undefined) updateData.title = title;
  if (type !== undefined) updateData.type = type;
  if (content !== undefined) updateData.content = content;
  if (assetId !== undefined) updateData.assetId = assetId;
  if (version !== undefined) updateData.version = version;

  // Status transition: draft → published (approve)
  if (newStatus === 'published' && existing.status !== 'published') {
    updateData.status = 'published';
    updateData.approvedById = session.user.id;
    updateData.approvedAt = new Date();
    if (approvalComment !== undefined) updateData.approvalComment = approvalComment;
  } else if (newStatus !== undefined && newStatus !== existing.status) {
    updateData.status = newStatus;
  }

  // Track last modifier on any content/status change
  const hasContentChange = title !== undefined || type !== undefined || content !== undefined || assetId !== undefined || version !== undefined || newStatus !== undefined;
  if (hasContentChange) {
    updateData.lastModifiedById = session.user.id;
  }

  if (Object.keys(updateData).length === 0) {
    const report = await prisma.report.findUnique({
      where: { id },
      include: reportInclude,
    });
    return NextResponse.json({ report, message: '변경사항이 없습니다.' });
  }

  const report = await prisma.report.update({
    where: { id },
    data: updateData,
    include: reportInclude,
  });

  const msg = newStatus === 'published' && existing.status !== 'published'
    ? '보고서가 승인되었습니다.'
    : '보고서가 업데이트되었습니다.';

  return NextResponse.json({ report, message: msg });
}

/** DELETE /api/reports?id=X */
export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ message: '삭제할 보고서 ID가 필요합니다.' }, { status: 400 });

  try {
    const report = await prisma.report.findFirst({
      where: { id, userId: session.user.id },
    });
    if (!report) {
      return NextResponse.json({ message: '보고서를 찾을 수 없거나 권한이 없습니다.' }, { status: 404 });
    }

    await prisma.report.delete({ where: { id } });
    return NextResponse.json({ message: '보고서가 성공적으로 삭제되었습니다.' });
  } catch (error) {
    return NextResponse.json({
      message: '보고서 삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

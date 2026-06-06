// ============================================================
// 보고서 API
//
// 진단 결과를 기반으로 한 통합 취약점 진단 결과(평가) 보고서를
// 생성, 조회, 관리합니다.
//
// GET  /api/reports          - 보고서 목록 조회
// GET  /api/reports?id=X     - 특정 보고서 상세 조회 (+ includeDetails=true 로 파싱된 내용 반환)
// POST /api/reports          - 새 보고서 생성 (diagnosticId로 통합 보고서 생성 지원)
// ============================================================

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
// ============================================================
// 통합 취약점 진단 결과 보고서 생성 서비스
// 진단 데이터 → 보안 점수, 취약점 분포, ISMS-P 매핑, 권고사항
// ============================================================
import { generateUnifiedReport } from '@/lib/services/report-generator';

/**
 * GET /api/reports
 * 
 * 보고서 목록 또는 특정 보고서 상세 정보를 조회합니다.
 * includeDetails=true 파라미터로 content JSON을 파싱하여 반환합니다.
 * 
 * @param assetId - 특정 자산의 보고서만 필터링
 * @param id - 특정 보고서 ID 조회
 * @param includeDetails - content JSON 파싱 포함 여부
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const assetId = searchParams.get('assetId');
  const id = searchParams.get('id');
  const includeDetails = searchParams.get('includeDetails') === 'true';
  const limitParam = searchParams.get('limit');

  // ============================================================
  // 특정 보고서 상세 조회
  // id 파라미터가 제공되면 단일 보고서의 상세 정보를 반환합니다.
  // ============================================================
  if (id) {
    const report = await prisma.report.findFirst({
      where: { id, userId: session.user.id },
      include: { asset: { select: { name: true, type: true, address: true } } },
    });
    if (!report) {
      return NextResponse.json({ message: '보고서를 찾을 수 없습니다.' }, { status: 404 });
    }

    // includeDetails=true 시 content JSON을 파싱하여 반환
    if (includeDetails) {
      let parsedContent = null;
      try {
        parsedContent = JSON.parse(report.content);
      } catch {
        parsedContent = { raw: report.content };
      }
      return NextResponse.json({ report: { ...report, parsedContent } });
    }

    return NextResponse.json({ report });
  }

  // ============================================================
  // 보고서 목록 조회
  // 모든 보고서를 최신순으로 반환합니다.
  // includeDetails=true 시 각 보고서의 content도 파싱하여 포함
  // ============================================================
  const where: Record<string, unknown> = { userId: session.user.id };
  if (assetId) where.assetId = assetId;

  const take = limitParam ? parseInt(limitParam, 10) : undefined;
  const reports = await prisma.report.findMany({
    where,
    include: { asset: { select: { name: true, type: true, address: true } } },
    orderBy: { createdAt: 'desc' },
    ...(take && take > 0 ? { take } : {}),
  });

  // includeDetails=true 시 content 파싱하여 각 보고서에 포함
  if (includeDetails) {
    const reportsWithParsed = reports.map(report => {
      let parsedContent = null;
      try {
        parsedContent = JSON.parse(report.content);
      } catch {
        parsedContent = null;
      }
      return { ...report, parsedContent };
    });
    return NextResponse.json({ reports: reportsWithParsed });
  }

  return NextResponse.json({ reports });
}

/**
 * POST /api/reports
 * 
 * 새 보고서를 생성합니다.
 * diagnosticId가 제공되면 통합 취약점 진단 결과 보고서를 자동 생성합니다.
 * (보안 점수, 취약점 분포, ISMS-P 매핑, 우선 조치 권고사항 포함)
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const body = await req.json();
  const { title, type, content, assetId, status, version, diagnosticId, scanUploadId, assetType: bodyAssetType } = body;

  // ============================================================
  // diagnosticId가 제공된 경우 통합 보고서 자동 생성
  // ============================================================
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
      include: { asset: { select: { name: true, type: true, address: true } } },
    });
    return NextResponse.json({ 
      report: { ...report, parsedContent: unifiedReport },
      message: '통합 취약점 진단 결과 보고서가 생성되었습니다.',
    });
  }

  // ============================================================
  // scanUploadId가 제공된 경우 ScanUpload 기반 통합 보고서 생성
  // ============================================================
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
      include: { asset: { select: { name: true, type: true, address: true } } },
    });
    return NextResponse.json({ 
      report: { ...report, parsedContent: unifiedReport },
      message: '스캔 기반 통합 보고서가 생성되었습니다.',
    });
  }

  // ============================================================
  // 일반 보고서 생성 (직접 content 제공)
  // ============================================================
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
    include: { asset: { select: { name: true, type: true, address: true } } },
  });

  return NextResponse.json({ report });
}

/** 보고서 삭제 */
export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  // 인증 체크
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  // ID 누락 검증
  if (!id) {
    return NextResponse.json({ message: '삭제할 보고서 ID가 필요합니다.' }, { status: 400 });
  }

  try {
    const report = await prisma.report.findFirst({
      // 소유권 확인
      where: { id, userId: session.user.id },
    });
    // 보고서 존재 확인
    if (!report) {
      return NextResponse.json({ message: '보고서를 찾을 수 없거나 권한이 없습니다.' }, { status: 404 });
    }

    // 보고서 레코드 삭제
    await prisma.report.delete({
      where: { id },
    });

    // 성공 응답 반환
    return NextResponse.json({ message: '보고서가 성공적으로 삭제되었습니다.' });
  } catch (error) {
    // 예외 오류 처리
    return NextResponse.json({
      message: '보고서 삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}


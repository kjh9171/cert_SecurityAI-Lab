import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { auth } from '@/lib/auth';
import { notifyEvidenceUploaded } from '@/lib/notifications/telegram';

const prisma = new PrismaClient();

/**
 * POST /api/v1/gap-analysis/evidence
 * 파일 업로드 - NeonDB 직접 저장 (Base64 인코딩)
 * 인증된 사용자만 업로드 가능
 */
export async function POST(req: NextRequest) {
  try {
    // 세션 확인
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const reportId = formData.get('reportId') as string;
    const file = formData.get('file') as File;
    const uploadedBy = formData.get('uploadedBy') as string || session.user.name || '사용자';

    if (!reportId || !file) {
      return NextResponse.json(
        { success: false, error: 'reportId and file are required' },
        { status: 400 }
      );
    }

    const userId = session.user.id;

    // 파일 내용을 ArrayBuffer로 읽기
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // DB 에 증적자료 기록 저장 (파일 내용 포함)
    const evidenceRecord = await prisma.operationEvidence.create({
      data: {
        statementId: 'temp-statement',
        userId: userId,
        fileName: file.name,
        fileKey: null, // S3 사용하지 않음
        fileContent: fileBuffer, // DB 직접 저장
        fileSize: file.size,
        mimeType: file.type,
        year: 2026,
        description: `Gap Analysis Evidence for ${reportId}`,
      }
    });

    // 텔레그램 알림 전송
    await notifyEvidenceUploaded(reportId, file.name, uploadedBy);

    return NextResponse.json({
      success: true,
      message: '증적자료 업로드 완료',
      evidenceId: evidenceRecord.id,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (error) {
    console.error('Evidence upload error:', error);
    return NextResponse.json(
      { success: false, error: '업로드 중 오류 발생' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/v1/gap-analysis/evidence
 * 증적자료 목록 조회 또는 파일 다운로드
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const url = new URL(req.url);
    const downloadId = url.searchParams.get('download');
    const reportId = url.searchParams.get('reportId');

    // 다운로드 요청
    if (downloadId) {
      const evidence = await prisma.operationEvidence.findUnique({
        where: { id: downloadId },
      });

      if (!evidence || evidence.userId !== session.user.id) {
        return new NextResponse('접근 권한이 없습니다.', { status: 403 });
      }

      if (!evidence.fileContent) {
        return new NextResponse('파일 내용이 없습니다.', { status: 404 });
      }

      // Blob으로 변환하여 응답
      const blob = new Blob([evidence.fileContent as unknown as BlobPart], { type: evidence.mimeType });
      return new NextResponse(blob, {
        headers: {
          'Content-Type': evidence.mimeType,
          'Content-Disposition': `attachment; filename="${evidence.fileName}"`,
        },
      });
    }

    // 목록 조회
    const evidences = await prisma.operationEvidence.findMany({
      where: {
        userId: session.user.id,
        ...(reportId ? { description: { contains: reportId } } : {}),
      },
      select: {
        id: true,
        fileName: true,
        fileSize: true,
        mimeType: true,
        createdAt: true,
        description: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      evidences,
    });
  } catch (error) {
    console.error('Evidence error:', error);
    return NextResponse.json(
      { success: false, error: '서버 오류' },
      { status: 500 }
    );
  }
}


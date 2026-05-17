import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { auth } from '@/lib/auth';
import { generatePresignedUrl, generateFileKey } from '@/lib/storage/s3';
import { notifyEvidenceUploaded } from '@/lib/notifications/telegram';

const prisma = new PrismaClient();

/**
 * POST /api/v1/gap-analysis/evidence
 * 파일 업로드를 위한 Presigned URL 생성 및 DB 기록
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

    const body = await req.json();
    const { reportId, gapItemIds, files } = body;

    if (!reportId || !files || files.length === 0) {
      return NextResponse.json(
        { success: false, error: 'reportId and files are required' },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    const userName = session.user.name || '사용자';

    // 각 파일에 대해 Presigned URL 생성 및 DB 기록
    const uploadUrls = await Promise.all(
      files.map(async (file: { name: string; type: string; size: number }) => {
        const fileKey = generateFileKey(userId, file.name);
        const uploadUrl = await generatePresignedUrl(fileKey, file.type);

        // DB 에 증적자료 기록 저장
        const evidenceRecord = await prisma.operationEvidence.create({
          data: {
            statementId: 'temp-statement',
            userId: userId,
            fileName: file.name,
            fileKey: fileKey,
            fileSize: file.size,
            mimeType: file.type,
            year: 2026,
            description: `Gap Analysis Evidence for ${reportId}`,
          }
        });

        return {
          fileName: file.name,
          uploadUrl,
          fileKey,
          evidenceId: evidenceRecord.id,
        };
      })
    );

    // 텔레그램 알림 전송
    for (const file of files) {
      await notifyEvidenceUploaded(reportId, file.name, userName);
    }

    return NextResponse.json({
      success: true,
      message: 'Presigned URLs 생성 완료',
      uploadUrls,
    });
  } catch (error) {
    console.error('Evidence upload error:', error);
    return NextResponse.json(
      { success: false, error: '업로드 URL 생성 중 오류 발생' },
      { status: 500 }
    );
  }
}


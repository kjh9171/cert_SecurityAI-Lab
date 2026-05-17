import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { reportId, gapItemIds, evidenceFiles } = body;

    if (!reportId) {
      return NextResponse.json(
        { success: false, error: 'reportId is required' },
        { status: 400 }
      );
    }

    // 증적자료 저장 (OperationEvidence 테이블 사용)
    const evidenceRecords = await Promise.all(
      evidenceFiles.map((fileName: string) =>
        prisma.operationEvidence.create({
          data: {
            statementId: 'temp-statement', // 실제 사용 시 적절한 statementId
            userId: 'temp-user',
            fileName: fileName,
            fileKey: `evidence/${reportId}/${fileName}`,
            fileSize: 0,
            mimeType: 'application/pdf',
            year: 2026,
          }
        })
      )
    );

    return NextResponse.json({
      success: true,
      message: '증적자료 업로드 완료',
      evidenceCount: evidenceRecords.length,
    });
  } catch (error) {
    console.error('Evidence upload error:', error);
    return NextResponse.json(
      { success: false, error: '업로드 중 오류 발생' },
      { status: 500 }
    );
  }
}


import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import * as fs from 'fs/promises';
import * as path from 'path';

// 임시 업로드 디렉토리 설정 (실제 운영 환경에서는 S3 같은 클라우드 스토리지 사용 권장)
const UPLOAD_DIR = process.env.UPLOAD_DIR || '/tmp/log-uploads';

export const dynamic = 'force-dynamic';

/**
 * POST /api/log-upload
 * 사용자로부터 로그 파일을 업로드하고, 분석을 위해 임시 저장소에 보관합니다.
 */
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    // 파일 데이터 추출 (multipart/form-data 처리 가정)
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const assetType = formData.get('assetType') as string; // 예: WEB_LOG, SYSTEM_LOG
    const title = formData.get('title') as string || '업로드된 로그 파일';

    if (!file) {
      return NextResponse.json({ error: '로그 파일을 첨부해야 합니다.' }, { status: 400 });
    }
    if (!assetType) {
        return NextResponse.json({ error: '자산 유형(Asset Type)을 지정해야 합니다.' }, { status: 400 });
    }

    // 파일 저장 경로 설정 및 디렉토리 생성 확인
    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const uploadPath = path.join(UPLOAD_DIR, uniqueId);

    await fs.mkdir(uploadPath, { recursive: true });
    const filePath = path.join(uploadPath, file.name);

    // 파일 저장 (Node.js 환경에서 File 객체를 Buffer로 변환하여 쓰기)
    const buffer = await file.arrayBuffer();
    await fs.writeFile(filePath, Buffer.from(buffer));

    // 1. 데이터베이스에 업로드 기록 생성 (임시 상태)
    const document = await prisma.document.create({
      data: {
        userId: session.user.id,
        title: title,
        type: 'LOG_FILE', // 새로운 문서 타입 지정
        content: `[파일 경로]: ${filePath}\n[분석 대기]`,
        // 실제 파일 정보는 별도 필드나 참조 테이블에 관리하는 것이 좋으나, 여기서는 content에 남김
      },
    });

    // 2. 분석 트리거 (실제로는 비동기 워크플로우를 통해 실행되어야 함)
    console.log(`[INFO] 로그 파일 ${filePath} 업로드 완료. ID: ${document.id}. 이제 AI 분석을 시작합니다.`);


    return NextResponse.json({ 
        success: true, 
        message: '로그 파일이 성공적으로 업로드되었습니다.', 
        documentId: document.id,
        fileName: file.name,
        analysisRequired: true
    });

  } catch (error) {
    console.error('Log upload failed:', error);
    return NextResponse.json({ error: '로그 파일 업로드 실패', details: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
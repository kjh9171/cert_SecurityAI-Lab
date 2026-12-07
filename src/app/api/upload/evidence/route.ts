import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  deleteEvidenceFile,
  evidenceStorageMode,
  evidenceUrl,
  parseEvidenceUrl,
  saveEvidenceFile,
} from '@/lib/evidence-storage';

// 증적자료는 private 저장소에 저장한다 (public/ 아래에 두면 인증 없이 열람 가능해진다).
const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * POST /api/upload/evidence — Upload evidence file
 * Body: multipart/form-data with file, type (isms|evaluation), recordId
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const evidenceType = formData.get('type') as string | null;
    const recordId = formData.get('recordId') as string | null;

    if (!file || !evidenceType || !recordId) {
      return NextResponse.json({ error: '파일, 타입, 레코드 ID는 필수입니다.' }, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({
        error: `지원하지 않는 파일 형식입니다. (PDF, DOCX, XLSX, PNG, JPG만 가능)`,
      }, { status: 415 });
    }

    // Validate file size
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: '파일 크기는 10MB를 초과할 수 없습니다.' }, { status: 413 });
    }

    // Save file (private storage — served only via authenticated download route)
    const userId = session.user.id;
    const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const ref = { userId, recordId, fileName: safeFileName };

    const arrayBuffer = await file.arrayBuffer();
    await saveEvidenceFile(ref, Buffer.from(arrayBuffer), file.type);

    const fileUrl = evidenceUrl(ref);

    return NextResponse.json({
      success: true,
      storage: evidenceStorageMode(),
      metadata: {
        url: fileUrl,
        name: file.name,
        size: file.size,
        type: file.type,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('[Evidence Upload Error]', error);
    return NextResponse.json({ error: '파일 업로드 중 서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

/**
 * DELETE /api/upload/evidence — Delete an evidence file
 * Query params: url (the file URL to delete), recordId, type
 */
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const fileUrl = searchParams.get('url');
    if (!fileUrl) {
      return NextResponse.json({ error: '파일 URL이 필요합니다.' }, { status: 400 });
    }

    const parsed = parseEvidenceUrl(fileUrl);
    if (!parsed) {
      return NextResponse.json({ error: '잘못된 파일 경로입니다.' }, { status: 400 });
    }

    // 소유자(또는 관리자)만 삭제 가능
    const isAdmin = session.user.role === 'ADMIN';
    if (parsed.userId !== session.user.id && !isAdmin) {
      return NextResponse.json({ error: '파일 삭제 권한이 없습니다.' }, { status: 403 });
    }

    await deleteEvidenceFile(parsed);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Evidence Delete Error]', error);
    return NextResponse.json({ error: '파일 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

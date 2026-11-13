import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import * as fs from 'fs/promises';
import * as path from 'path';

// 증적자료는 private 저장소에 저장한다 (public/ 아래에 두면 인증 없이 열람 가능해진다).
const EVIDENCE_BASE_PATH = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads', 'evidence');
const UPLOAD_URL_PREFIX = '/api/uploads/evidence';
const LEGACY_URL_PREFIX = '/uploads/evidence';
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
    const fileDir = path.join(EVIDENCE_BASE_PATH, userId, recordId);
    const filePath = path.join(fileDir, safeFileName);

    await fs.mkdir(fileDir, { recursive: true });
    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(filePath, Buffer.from(arrayBuffer));

    const fileUrl = `${UPLOAD_URL_PREFIX}/${userId}/${recordId}/${safeFileName}`;

    return NextResponse.json({
      success: true,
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

/** URL → (userId, recordId, fileName) 파싱. 신규/레거시 prefix 모두 허용. */
function parseEvidenceUrl(rawUrl: string): { userId: string; recordId: string; fileName: string } | null {
  let p = rawUrl.split('?')[0];
  if (p.startsWith(UPLOAD_URL_PREFIX + '/')) p = p.slice(UPLOAD_URL_PREFIX.length + 1);
  else if (p.startsWith(LEGACY_URL_PREFIX + '/')) p = p.slice(LEGACY_URL_PREFIX.length + 1);
  else return null;

  const segments = p.split('/').filter(Boolean);
  if (segments.length !== 3) return null;
  const [userId, recordId, fileName] = segments;
  if ([userId, recordId, fileName].some((s) => s === '..' || s.includes('\0'))) return null;
  return { userId, recordId, fileName };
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

    const fullPath = path.join(EVIDENCE_BASE_PATH, parsed.userId, parsed.recordId, parsed.fileName);
    const resolved = path.resolve(fullPath);
    if (!resolved.startsWith(path.resolve(EVIDENCE_BASE_PATH) + path.sep)) {
      return NextResponse.json({ error: '잘못된 파일 경로입니다.' }, { status: 400 });
    }

    try {
      await fs.unlink(resolved);
    } catch {
      // File may already be deleted
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Evidence Delete Error]', error);
    return NextResponse.json({ error: '파일 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

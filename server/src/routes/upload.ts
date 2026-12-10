import { Hono } from 'hono';
import { put } from '@vercel/blob';
import { requireSession } from '../middleware/auth.js';
import {
  deleteEvidenceFile,
  evidenceStorageMode,
  evidenceUrl,
  parseEvidenceUrl,
  saveEvidenceFile,
} from '../lib/evidence-storage.js';

const upload = new Hono();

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
upload.post('/evidence', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File | null;
    const evidenceType = formData.get('type') as string | null;
    const recordId = formData.get('recordId') as string | null;

    if (!file || !evidenceType || !recordId) {
      return c.json({ error: '파일, 타입, 레코드 ID는 필수입니다.' }, 400);
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return c.json({
        error: `지원하지 않는 파일 형식입니다. (PDF, DOCX, XLSX, PNG, JPG만 가능)`,
      }, 415);
    }

    // Validate file size
    if (file.size > MAX_SIZE) {
      return c.json({ error: '파일 크기는 10MB를 초과할 수 없습니다.' }, 413);
    }

    // Save file (private storage — served only via authenticated download route)
    const userId = user.id;
    const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const ref = { userId, recordId, fileName: safeFileName };

    const arrayBuffer = await file.arrayBuffer();
    await saveEvidenceFile(ref, Buffer.from(arrayBuffer), file.type);

    const fileUrl = evidenceUrl(ref);

    return c.json({
      success: true,
      storage: evidenceStorageMode(),
      metadata: {
        url: fileUrl,
        name: file.name,
        size: file.size,
        type: file.type,
      },
    }, 201);
  } catch (error) {
    console.error('[Evidence Upload Error]', error);
    return c.json({ error: '파일 업로드 중 서버 오류가 발생했습니다.' }, 500);
  }
});

/**
 * DELETE /api/upload/evidence — Delete an evidence file
 * Query params: url (the file URL to delete), recordId, type
 */
upload.delete('/evidence', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const fileUrl = c.req.query('url');
    if (!fileUrl) {
      return c.json({ error: '파일 URL이 필요합니다.' }, 400);
    }

    const parsed = parseEvidenceUrl(fileUrl);
    if (!parsed) {
      return c.json({ error: '잘못된 파일 경로입니다.' }, 400);
    }

    // 소유자(또는 관리자)만 삭제 가능
    const isAdmin = user.role === 'ADMIN';
    if (parsed.userId !== user.id && !isAdmin) {
      return c.json({ error: '파일 삭제 권한이 없습니다.' }, 403);
    }

    await deleteEvidenceFile(parsed);

    return c.json({ success: true });
  } catch (error) {
    console.error('[Evidence Delete Error]', error);
    return c.json({ error: '파일 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

/**
 * POST /api/upload/notice — Upload a notice attachment (admin only, Vercel Blob)
 */
const NOTICE_ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'text/plain',
  'text/csv',
  'application/zip',
  'application/x-zip-compressed',
];
const NOTICE_MAX_SIZE = 50 * 1024 * 1024; // 50MB

upload.post('/notice', requireSession, async (c) => {
  const user = c.get('user');

  if (user.role !== 'ADMIN') {
    return c.json({ error: '관리자 권한이 필요합니다.' }, 403);
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return c.json(
      { error: '파일 저장소가 설정되지 않았습니다. BLOB_READ_WRITE_TOKEN 을 설정해주세요.' },
      503,
    );
  }

  try {
    let formData: FormData;
    try {
      formData = await c.req.formData();
    } catch (formError) {
      console.error('[Notice Upload] Invalid FormData:', formError);
      return c.json({ error: '요청 데이터를 읽을 수 없습니다. 올바른 FormData인지 확인해주세요.' }, 400);
    }

    const file = formData.get('file') as File | null;

    if (!file) {
      return c.json({ error: '파일이 필요합니다. (form field name: "file")' }, 400);
    }

    if (!file.name) {
      return c.json({ error: '파일명이 없습니다.' }, 400);
    }

    if (!NOTICE_ALLOWED_TYPES.includes(file.type)) {
      return c.json({
        error: `지원하지 않는 파일 형식입니다. (${file.type}) (PDF, DOCX, XLSX, PPTX, DOC, XLS, CSV, TXT, ZIP, PNG, JPG, GIF, WEBP, SVG만 가능)`,
      }, 415);
    }

    if (file.size > NOTICE_MAX_SIZE) {
      return c.json({
        error: `파일 크기는 ${Math.round(NOTICE_MAX_SIZE / 1024 / 1024)}MB를 초과할 수 없습니다. (업로드: ${(file.size / 1024 / 1024).toFixed(1)}MB)`,
      }, 413);
    }

    const safeFileName = `notices/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

    let blob;
    try {
      blob = await put(safeFileName, file, {
        access: 'public',
        contentType: file.type,
        addRandomSuffix: false,
      });
    } catch (blobError) {
      console.error('[Notice Upload] Vercel Blob upload failed:', blobError);
      return c.json({ error: '파일 업로드 중 오류가 발생했습니다. 스토리지 서비스를 확인해주세요.' }, 500);
    }

    return c.json({
      success: true,
      name: file.name,
      size: file.size,
      type: file.type,
      url: blob.url,
    }, 201);
  } catch (error) {
    console.error('[Notice Upload] Unexpected error:', error instanceof Error ? error.stack : error);
    return c.json({ error: '파일 업로드 중 예상치 못한 오류가 발생했습니다. 관리자에게 문의하세요.' }, 500);
  }
});

export default upload;

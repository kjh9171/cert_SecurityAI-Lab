import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import type { Session } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { put } from '@vercel/blob';

const ALLOWED_TYPES = [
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
const MAX_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(req: NextRequest) {
  let session: Session | null = null;
  try {
    session = await getServerSession(authOptions);
  } catch (sessionError) {
    console.error('[Notice Upload] Session check failed:', sessionError);
    return NextResponse.json({ error: '인증 세션을 확인할 수 없습니다.' }, { status: 401 });
  }

  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: '파일 저장소가 설정되지 않았습니다. BLOB_READ_WRITE_TOKEN 을 설정해주세요.' },
      { status: 503 },
    );
  }

  try {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch (formError) {
      console.error('[Notice Upload] Invalid FormData:', formError);
      return NextResponse.json({ error: '요청 데이터를 읽을 수 없습니다. 올바른 FormData인지 확인해주세요.' }, { status: 400 });
    }

    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '파일이 필요합니다. (form field name: "file")' }, { status: 400 });
    }

    if (!file.name) {
      return NextResponse.json({ error: '파일명이 없습니다.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({
        error: `지원하지 않는 파일 형식입니다. (${file.type}) (PDF, DOCX, XLSX, PPTX, DOC, XLS, CSV, TXT, ZIP, PNG, JPG, GIF, WEBP, SVG만 가능)`,
      }, { status: 415 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({
        error: `파일 크기는 ${Math.round(MAX_SIZE / 1024 / 1024)}MB를 초과할 수 없습니다. (업로드: ${(file.size / 1024 / 1024).toFixed(1)}MB)`,
      }, { status: 413 });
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
      return NextResponse.json({ error: '파일 업로드 중 오류가 발생했습니다. 스토리지 서비스를 확인해주세요.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      name: file.name,
      size: file.size,
      type: file.type,
      url: blob.url,
    }, { status: 201 });
  } catch (error) {
    console.error('[Notice Upload] Unexpected error:', error instanceof Error ? error.stack : error);
    return NextResponse.json({ error: '파일 업로드 중 예상치 못한 오류가 발생했습니다. 관리자에게 문의하세요.' }, { status: 500 });
  }
}

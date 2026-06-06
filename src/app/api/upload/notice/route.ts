import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import * as fs from 'fs/promises';
import * as path from 'path';

const NOTICE_BASE_PATH = path.join(process.cwd(), 'public', 'uploads', 'notices');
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

const ERROR_MESSAGES: Record<string, string> = {
  ENOENT: '파일 저장 경로를 찾을 수 없습니다.',
  EACCES: '파일 저장 권한이 없습니다.',
  ENOSPC: '디스크 공간이 부족합니다.',
  EEXIST: '파일이 이미 존재합니다.',
};

function getClientMessage(error: unknown): string {
  if (error instanceof Error && 'code' in error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  }
  return '파일 업로드 중 서버 오류가 발생했습니다.';
}

export async function POST(req: NextRequest) {
  let session: any;
  try {
    session = await getServerSession(authOptions);
  } catch (sessionError) {
    console.error('[Notice Upload] Session check failed:', sessionError);
    return NextResponse.json({ error: '인증 세션을 확인할 수 없습니다.' }, { status: 401 });
  }

  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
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

    const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const filePath = path.join(NOTICE_BASE_PATH, safeFileName);

    try {
      await fs.mkdir(NOTICE_BASE_PATH, { recursive: true });
    } catch (mkdirError) {
      console.error('[Notice Upload] Directory creation failed:', mkdirError);
      return NextResponse.json({ error: '업로드 디렉토리를 생성할 수 없습니다.' }, { status: 500 });
    }

    let arrayBuffer: ArrayBuffer;
    try {
      arrayBuffer = await file.arrayBuffer();
    } catch (bufferError) {
      console.error('[Notice Upload] Failed to read file buffer:', bufferError);
      return NextResponse.json({ error: '파일 데이터를 읽을 수 없습니다.' }, { status: 500 });
    }

    try {
      await fs.writeFile(filePath, Buffer.from(arrayBuffer));
    } catch (writeError) {
      console.error('[Notice Upload] File write failed:', writeError);
      const clientMsg = getClientMessage(writeError);
      return NextResponse.json({ error: clientMsg }, { status: 500 });
    }

    const fileUrl = `/uploads/notices/${safeFileName}`;

    return NextResponse.json({
      success: true,
      name: file.name,
      size: file.size,
      type: file.type,
      url: fileUrl,
    }, { status: 201 });
  } catch (error) {
    console.error('[Notice Upload] Unexpected error:', error instanceof Error ? error.stack : error);
    return NextResponse.json({ error: '파일 업로드 중 예상치 못한 오류가 발생했습니다. 관리자에게 문의하세요.' }, { status: 500 });
  }
}

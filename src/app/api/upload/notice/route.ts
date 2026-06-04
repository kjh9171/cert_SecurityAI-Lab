import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import * as fs from 'fs/promises';
import * as path from 'path';

const NOTICE_BASE_PATH = path.join(process.cwd(), 'public', 'uploads', 'notices');
const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'text/plain',
  'application/zip',
];
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '파일이 필요합니다.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({
        error: '지원하지 않는 파일 형식입니다. (PDF, DOCX, XLSX, PPTX, DOC, XLS, TXT, ZIP, PNG, JPG, GIF, WEBP만 가능)',
      }, { status: 415 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: '파일 크기는 20MB를 초과할 수 없습니다.' }, { status: 413 });
    }

    const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const filePath = path.join(NOTICE_BASE_PATH, safeFileName);

    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(filePath, Buffer.from(arrayBuffer));

    const fileUrl = `/uploads/notices/${safeFileName}`;

    return NextResponse.json({
      success: true,
      name: file.name,
      size: file.size,
      type: file.type,
      url: fileUrl,
    }, { status: 201 });
  } catch (error) {
    console.error('[Notice Upload Error]', error);
    return NextResponse.json({ error: '파일 업로드 중 서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

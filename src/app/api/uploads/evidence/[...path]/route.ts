import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import * as fs from 'fs/promises';
import * as path from 'path';

// 증적자료 private 저장소 (업로드 시 /api/uploads/evidence/... URL로 발급됨)
const EVIDENCE_BASE_PATH = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads', 'evidence');

const EXT_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

/**
 * GET /api/uploads/evidence/[...path]
 * 소유자(또는 관리자)만 열람 가능한 증적자료 다운로드 라우트.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { path: string[] } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  const segments = params.path ?? [];
  if (segments.length !== 3) {
    return NextResponse.json({ error: '잘못된 파일 경로입니다.' }, { status: 400 });
  }

  const [userId, recordId, fileName] = segments;
  if ([userId, recordId, fileName].some((s) => !s || s === '..' || s.includes('\0') || s.includes('/') || s.includes('\\'))) {
    return NextResponse.json({ error: '잘못된 파일 경로입니다.' }, { status: 400 });
  }

  // 소유자 또는 관리자만 열람 가능
  const isAdmin = session.user.role === 'ADMIN';
  if (userId !== session.user.id && !isAdmin) {
    return NextResponse.json({ error: '파일 열람 권한이 없습니다.' }, { status: 403 });
  }

  const resolved = path.resolve(path.join(EVIDENCE_BASE_PATH, userId, recordId, fileName));
  if (!resolved.startsWith(path.resolve(EVIDENCE_BASE_PATH) + path.sep)) {
    return NextResponse.json({ error: '잘못된 파일 경로입니다.' }, { status: 400 });
  }

  try {
    const data = await fs.readFile(resolved);
    const ext = path.extname(fileName).toLowerCase();
    const contentType = EXT_MIME[ext] ?? 'application/octet-stream';

    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(data.length),
        'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: '파일을 찾을 수 없습니다.' }, { status: 404 });
  }
}

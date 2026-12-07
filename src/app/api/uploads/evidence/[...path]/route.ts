import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { readEvidenceFile } from '@/lib/evidence-storage';

/**
 * GET /api/uploads/evidence/[...path]
 * 소유자(또는 관리자)만 열람 가능한 증적자료 다운로드 라우트.
 * (파일 시스템 또는 Vercel Blob private 저장소)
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

  try {
    const file = await readEvidenceFile({ userId, recordId, fileName });
    if (!file) {
      return NextResponse.json({ error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(file.data), {
      status: 200,
      headers: {
        'Content-Type': file.contentType,
        'Content-Length': String(file.size),
        'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('[Evidence Download Error]', error);
    return NextResponse.json({ error: '파일을 찾을 수 없습니다.' }, { status: 404 });
  }
}

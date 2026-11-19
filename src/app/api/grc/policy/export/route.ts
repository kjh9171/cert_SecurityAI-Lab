import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import { sanitizeText } from '@/lib/sanitize';
import { logActivity } from '@/lib/activity';
import { markdownToDocxBuffer } from '@/lib/grc/docx';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_MARKDOWN = 200_000;

/**
 * POST /api/grc/policy/export
 * Body: { markdown: string, title?: string }
 * AI 생성 정책 초안(마크다운)을 .docx 파일로 반환한다. (PRO)
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '정책 보내기는 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: '잘못된 JSON 요청입니다.' }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const markdown = typeof raw.markdown === 'string' ? raw.markdown : '';
  const title = sanitizeText(typeof raw.title === 'string' ? raw.title : '정책 초안').slice(0, 120) || '정책 초안';

  if (!markdown.trim()) {
    return NextResponse.json({ message: 'markdown 내용이 필요합니다.' }, { status: 400 });
  }
  if (markdown.length > MAX_MARKDOWN) {
    return NextResponse.json({ message: '문서가 너무 큽니다.' }, { status: 400 });
  }

  const buffer = await markdownToDocxBuffer(title, markdown);

  await logActivity({
    userId: session.user.id,
    type: 'MANUAL_UPDATE',
    action: '정책 DOCX 내보내기',
    target: `title=${title.slice(0, 40)} bytes=${buffer.length}`,
  }).catch(() => {});

  const filename = `${title.replace(/[\\/:*?"<>|]/g, '_')}.docx`;
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

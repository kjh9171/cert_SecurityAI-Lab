import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import { resolveWorkspace, WorkspaceError, canWrite } from '@/lib/grc/tenancy';
import { reviewEvidenceVision } from '@/lib/grc/evidence/vision-review';

export const dynamic = 'force-dynamic';
export const maxDuration = 180;

const VISION_MIME = new Set(['image/png', 'image/jpeg']);
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * POST /api/grc/evidence/vision
 * multipart/form-data: file=<image/png|jpeg>, organizationId?=
 * 비전 모델로 증적 이미지를 분석하여 { extractedText, summary, suggestedControlCodes, aiReviewComment } 반환.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '증적 AI 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ message: 'multipart/form-data 요청이 필요합니다.' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ message: 'file이 필요합니다.' }, { status: 400 });
  }
  if (!VISION_MIME.has(file.type)) {
    return NextResponse.json({ message: '비전 분석은 PNG/JPEG만 지원합니다. (PDF/문서는 텍스트로 붙여넣기)' }, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ message: '파일은 최대 10MB까지 가능합니다.' }, { status: 413 });
  }

  const organizationId = formData.get('organizationId');
  let workspace;
  try {
    workspace = await resolveWorkspace(
      session.user.id,
      { organizationId: typeof organizationId === 'string' && organizationId.trim() ? organizationId.trim() : undefined },
    );
  } catch (error) {
    if (error instanceof WorkspaceError) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    throw error;
  }

  if (!canWrite(workspace)) {
    return NextResponse.json({ message: '증적을 등록할 권한이 없습니다.' }, { status: 403 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString('base64');

  const result = await reviewEvidenceVision({ base64, mimeType: file.type });

  return NextResponse.json({
    ...result,
    workspace: { organizationId: workspace.organizationId, role: workspace.role },
  });
}

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/scripts/download/[scriptId]
 * 사용자에게 스크립트를 다운로드할 수 있는 URL 또는 파일을 제공합니다.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { scriptId: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { scriptId } = params;

    if (!scriptId) {
      return NextResponse.json({ error: '스크립트 ID가 필요합니다' }, { status: 400 });
    }

    // 관리자 권한 체크 (Admin/Super-Admin은 무제한 접근 허용)
    const isAdmin = session.user?.role === 'ADMIN' || session.user?.role === 'SUPER_ADMIN';

    if (!isAdmin) {
      // 사용자 플랜 검사 로직 추가 필요 (예: Premium 여부, 또는 특정 자산 유형 제한)
      // 임시로 관리자 권한이 아니면 접근 불가 처리합니다. 실제로는 planType을 확인해야 함.
      return NextResponse.json({ error: '접근 권한이 없습니다. 프리미엄 플랜 가입 또는 관리자 권한이 필요합니다.' }, { status: 403 });
    }

    // 스크립트와 최신 버전을 조회하여 다운로드할 콘텐츠를 가져옵니다.
    const scriptWithVersion = await prisma.script.findUnique({
      where: { id: scriptId },
      include: {
        versions: {
          orderBy: { createdAt: 'desc' },
          take: 1, // 최신 버전만 사용
        },
      },
    });

    if (!scriptWithVersion || !scriptWithVersion.versions || scriptWithVersion.versions.length === 0) {
      return NextResponse.json({ error: '스크립트 또는 유효한 버전이 존재하지 않습니다.' }, { status: 404 });
    }

    const latestVersion = scriptWithVersion.versions[0];
    if (!latestVersion || !latestVersion.content) {
        return NextResponse.json({ error: '다운로드할 스크립트 내용이 없습니다.' }, { status: 404 });
    }


    // 다운로드 스트림 생성 (실제 파일 다운로드를 시뮬레이션)
    const filename = `${scriptWithVersion.name}_v${latestVersion.version}.sh`;
    const content = latestVersion.content;

    return new NextResponse(Buffer.from(content), {
      status: 200,
      headers: {
        'Content-Type': 'application/x-sh',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });

  } catch (error) {
    console.error('Script download failed:', error);
    return NextResponse.json({ error: '스크립트 다운로드 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
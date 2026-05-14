import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: 스크립트 목록 조회 (버전 정보 포함)
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const scripts = await prisma.script.findMany({
      include: {
        versions: true,
        errors: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedScripts = scripts.map(script => ({
      id: script.id,
      name: script.name,
      description: script.description,
      category: script.category,
      osType: script.osType,
      isActive: script.isActive,
      versionCount: script.versions.length,
      errorCount: script.errors.length,
      createdAt: script.createdAt.toISOString(),
    }));

    return NextResponse.json(formattedScripts);
  } catch (error) {
    console.error('Failed to fetch scripts:', error);
    return NextResponse.json({ error: '스크립트 조회 실패' }, { status: 500 });
  }
}

// POST: 스크립트 생성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, category, osType, content, isActive } = body;

    const validAssetTypes = ['SERVER_UNIX', 'SERVER_WINDOWS', 'WORKSTATION', 'NETWORK_DEVICE', 'SECURITY_DEVICE', 'CLOUD_AWS', 'CLOUD_AZURE', 'CLOUD_GCP'];
    const finalCategory = validAssetTypes.includes(category) ? category : 'SERVER_UNIX';
    const finalOsType = osType || 'LINUX';

    // 스크립트와 첫 번째 버전을 트랜잭션으로 생성
    const result = await prisma.$transaction(async (tx) => {
      const script = await tx.script.create({
        data: {
          name,
          description,
          category: finalCategory,
          osType: finalOsType,
          content,
          isActive: isActive ?? true,
        },
      });

      // 첫 번째 버전 생성
      const version = await tx.scriptVersion.create({
        data: {
          scriptId: script.id,
          version: 1,
          content,
          changeNote: '초기 버전',
          createdBy: session.user.email || 'admin',
        },
      });

      return { script, version };
    });

    return NextResponse.json(result.script);
  } catch (error) {
    console.error('Failed to create script:', error);
    return NextResponse.json({ error: '스크립트 생성 실패' }, { status: 500 });
  }
}

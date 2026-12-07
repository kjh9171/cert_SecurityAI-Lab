import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { generateNetworkTopology, type RegisteredAssetSummary } from '@/lib/ai';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const prompt: string = (body?.prompt || '').toString().trim();

    if (!prompt) {
      return NextResponse.json({ message: '프롬프트를 입력해주세요.' }, { status: 400 });
    }

    if (prompt.length > 4000) {
      return NextResponse.json({ message: '프롬프트는 4000자 이하로 입력해주세요.' }, { status: 400 });
    }

    const assets = await prisma.asset.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        name: true,
        type: true,
        address: true,
        ipAddresses: true,
        networkZone: true,
        status: true,
        os: true,
      },
    });

    const assetSummary: RegisteredAssetSummary[] = assets.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      address: a.address,
      ipAddresses: a.ipAddresses || [],
      networkZone: a.networkZone,
      status: a.status,
      os: a.os,
    }));

    const result = await generateNetworkTopology({ prompt, assets: assetSummary });

    return NextResponse.json({
      ...result,
      assetCount: assets.length,
    });
  } catch (error) {
    console.error('[Network Diagram Generate Error]', error);
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'AI 네트워크 구성도 생성 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}

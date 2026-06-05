import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (id) {
      const topology = await prisma.networkTopology.findUnique({
        where: { id, userId: session.user.id },
      });
      if (!topology) {
        return NextResponse.json({ message: '구성도를 찾을 수 없습니다.' }, { status: 404 });
      }
      return NextResponse.json({ topology });
    }

    const topologies = await prisma.networkTopology.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ topologies });
  } catch (error) {
    console.error('[NetworkDiagram GET Error]', error);
    return NextResponse.json({ message: '구성도 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await req.json();
    const { id, name, description, prompt, diagramData, assetIds, generatedByAI } = body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ message: '구성도 이름은 필수입니다.' }, { status: 400 });
    }
    if (!diagramData || typeof diagramData !== 'object') {
      return NextResponse.json({ message: '구성도 데이터가 올바르지 않습니다.' }, { status: 400 });
    }

    if (id) {
      const existing = await prisma.networkTopology.findUnique({
        where: { id, userId: session.user.id },
      });
      if (!existing) {
        return NextResponse.json({ message: '수정 권한이 없거나 구성도가 존재하지 않습니다.' }, { status: 404 });
      }
      const updated = await prisma.networkTopology.update({
        where: { id },
        data: {
          name: name.trim(),
          description: description || null,
          prompt: prompt || null,
          diagramData,
          assetIds: Array.isArray(assetIds) ? assetIds : [],
          generatedByAI: generatedByAI ?? existing.generatedByAI,
        },
      });
      return NextResponse.json({ topology: updated });
    }

    const created = await prisma.networkTopology.create({
      data: {
        userId: session.user.id,
        name: name.trim(),
        description: description || null,
        prompt: prompt || null,
        diagramData,
        assetIds: Array.isArray(assetIds) ? assetIds : [],
        generatedByAI: generatedByAI ?? true,
      },
    });

    return NextResponse.json({ topology: created });
  } catch (error) {
    console.error('[NetworkDiagram POST Error]', error);
    return NextResponse.json({ message: '구성도 저장 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.networkTopology.findUnique({
      where: { id, userId: session.user.id },
    });
    if (!existing) {
      return NextResponse.json({ message: '삭제 권한이 없거나 구성도가 존재하지 않습니다.' }, { status: 404 });
    }

    await prisma.networkTopology.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[NetworkDiagram DELETE Error]', error);
    return NextResponse.json({ message: '구성도 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

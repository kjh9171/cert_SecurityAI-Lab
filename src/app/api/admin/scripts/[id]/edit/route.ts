import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const scripts = await prisma.script.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(scripts);
  } catch (error) {
    console.error('Failed to fetch scripts:', error);
    return NextResponse.json({ error: '스크립트 조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, category, osType, isActive, content } = body;

    const validAssetTypes = ['SERVER_UNIX', 'SERVER_WINDOWS', 'REMOTELY_MANAGED', 'WORKSTATION', 'NETWORK_DEVICE', 'SECURITY_DEVICE', 'CLOUD_AWS', 'CLOUD_AZURE', 'CLOUD_GCP'];
    const finalCategory = validAssetTypes.includes(category) ? category : 'SERVER_UNIX';
    const finalOsType = osType || 'LINUX';

    const script = await prisma.script.create({
      data: {
        name,
        description,
        category: finalCategory as any,
        osType: finalOsType as any,
        isActive: isActive ?? true,
      },
    });

     await prisma.scriptVersion.create({
       data: {
         scriptId: script.id,
         version: 1,
         content: content || '',
         isActive: true,
       },
     });

    return NextResponse.json(script);
  } catch (error) {
    console.error('Failed to create script:', error);
    return NextResponse.json({ error: '스크립트 생성 실패' }, { status: 500 });
  }
}
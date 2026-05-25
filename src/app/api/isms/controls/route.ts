import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') || 'tree';

    const controls = await prisma.iSMSControl.findMany({
      orderBy: { order: 'asc' },
    });

    // Flat format
    if (format === 'flat') {
      return NextResponse.json({ controls });
    }

    // Tree format: domain > area > items
    const treeMap = new Map<string, Map<string, typeof controls>>();
    for (const c of controls) {
      if (!treeMap.has(c.domain)) treeMap.set(c.domain, new Map());
      const areaMap = treeMap.get(c.domain)!;
      if (!areaMap.has(c.area)) areaMap.set(c.area, []);
      areaMap.get(c.area)!.push(c);
    }

    const tree = Array.from(treeMap.entries()).map(([domain, areas]) => ({
      domain,
      areas: Array.from(areas.entries()).map(([area, items]) => ({
        area,
        items: items.map(({ code, title, objective, description, requirement, keyChecks, order }) => ({
          code, title, objective, description, requirement, keyChecks, order,
        })),
      })),
    }));

    return NextResponse.json({ controls, tree });
  } catch (error) {
    console.error('[ISMS Controls Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { Role } from '@/types/rbac';

async function requireManagerOrAdmin(): Promise<{ id: string; role: Role } | NextResponse> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 }) as NextResponse;
  }
  const role = session.user.role as Role;
  if (role !== 'ADMIN' && role !== 'MANAGER') {
    return NextResponse.json({ message: '관리자 또는 매니저 권한이 필요합니다.' }, { status: 403 }) as NextResponse;
  }
  return { id: session.user.id, role };
}

export async function GET(request: Request) {
  const auth = await requireManagerOrAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain') || '';
    const area = searchParams.get('area') || '';
    const search = searchParams.get('search') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));

    const where: Record<string, unknown> = {};
    if (domain) where.domain = domain;
    if (area) where.area = area;
    if (search) {
      where.OR = [
        { code: { contains: search } },
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const skip = (page - 1) * limit;

    const [controls, total, domainStats, areas] = await Promise.all([
      prisma.iSMSControl.findMany({
        where,
        orderBy: [{ domain: 'asc' }, { area: 'asc' }, { order: 'asc' }],
        skip,
        take: limit,
        include: {
          _count: { select: { gapAnalyses: true, ismsspecs: true, evaluations: true } },
        },
      }),
      prisma.iSMSControl.count({ where }),
      prisma.iSMSControl.groupBy({
        by: ['domain'],
        _count: { id: true },
        orderBy: { domain: 'asc' },
      }),
      prisma.iSMSControl.findMany({
        select: { area: true, domain: true },
        distinct: ['area', 'domain'],
        orderBy: [{ domain: 'asc' }, { area: 'asc' }],
      }),
    ]);

    const areaMap: Record<string, string[]> = {};
    for (const a of areas) {
      if (!areaMap[a.domain]) areaMap[a.domain] = [];
      if (!areaMap[a.domain].includes(a.area)) areaMap[a.domain].push(a.area);
    }

    return NextResponse.json({
      controls,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      domains: domainStats.map((d: { domain: string; _count: { id: number } }) => ({
        domain: d.domain,
        count: d._count.id,
      })),
      areas: areaMap,
    });
  } catch (error) {
    console.error('[ISMS Manuals GET Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireManagerOrAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { code, domain, area, title, description, requirement, objective, keyChecks, order } = body;

    const missingFields: string[] = [];
    if (!code) missingFields.push('code');
    if (!domain) missingFields.push('domain');
    if (!area) missingFields.push('area');
    if (!title) missingFields.push('title');
    if (missingFields.length > 0) {
      return NextResponse.json({
        message: `필수 항목이 누락되었습니다: ${missingFields.join(', ')}`,
      }, { status: 400 });
    }

    const existing = await prisma.iSMSControl.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json({ message: `이미 존재하는 통제항목 코드입니다: ${code}` }, { status: 409 });
    }

    const control = await prisma.iSMSControl.create({
      data: {
        code, domain, area, title,
        description: description || null,
        requirement: requirement || null,
        objective: objective || null,
        keyChecks: keyChecks || null,
        order: order ?? 0,
      },
    });

    return NextResponse.json({ control, message: '통제항목이 생성되었습니다.' }, { status: 201 });
  } catch (error) {
    console.error('[ISMS Manuals POST Error]', error);
    return NextResponse.json({ message: '통제항목 생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireManagerOrAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { id, code, domain, area, title, description, requirement, objective, keyChecks, order } = body;

    if (!id) {
      return NextResponse.json({ message: '통제항목 ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.iSMSControl.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: '존재하지 않는 통제항목입니다.' }, { status: 404 });
    }

    if (code && code !== existing.code) {
      const duplicateCode = await prisma.iSMSControl.findUnique({ where: { code } });
      if (duplicateCode) {
        return NextResponse.json({ message: `이미 존재하는 통제항목 코드입니다: ${code}` }, { status: 409 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (code !== undefined) updateData.code = code;
    if (domain !== undefined) updateData.domain = domain;
    if (area !== undefined) updateData.area = area;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (requirement !== undefined) updateData.requirement = requirement;
    if (objective !== undefined) updateData.objective = objective;
    if (keyChecks !== undefined) updateData.keyChecks = keyChecks;
    if (order !== undefined) updateData.order = order;

    const control = await prisma.iSMSControl.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ control, message: '통제항목이 수정되었습니다.' });
  } catch (error) {
    console.error('[ISMS Manuals PUT Error]', error);
    return NextResponse.json({ message: '통제항목 수정 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireManagerOrAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: '통제항목 ID가 필요합니다.' }, { status: 400 });
    }

    const existing = await prisma.iSMSControl.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: '존재하지 않는 통제항목입니다.' }, { status: 404 });
    }

    const [gapCount, specCount, evalCount, mappingCount, scanCount] = await Promise.all([
      prisma.gapAnalysis.count({ where: { complianceItemId: id } }),
      prisma.iSMSSpec.count({ where: { controlId: existing.code } }),
      prisma.evaluation.count({ where: { checkId: existing.code } }),
      prisma.vulnISMSMapping.count({ where: { controlId: existing.code } }),
      prisma.scanResult.count({ where: { complianceItemId: existing.code } }),
    ]);

    const totalRelated = gapCount + specCount + evalCount + mappingCount + scanCount;
    if (totalRelated > 0) {
      return NextResponse.json({
        message: `이 통제항목을 참조하는 데이터가 ${totalRelated}건 있습니다. 먼저 관련 데이터를 정리 후 삭제해주세요.`,
        related: { gapCount, specCount, evalCount, mappingCount, scanCount, total: totalRelated },
      }, { status: 409 });
    }

    await prisma.iSMSControl.delete({ where: { id } });
    return NextResponse.json({ message: '통제항목이 삭제되었습니다.' });
  } catch (error) {
    console.error('[ISMS Manuals DELETE Error]', error);
    return NextResponse.json({ message: '통제항목 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

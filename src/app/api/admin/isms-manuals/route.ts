// ============================================================
// /api/admin/isms-manuals — ISMS 통제항목(ISMSControl) 관리 API
// 관리자가 전체 ISMS-P 통제항목을 추가/수정/삭제/조회
// ============================================================
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

// ============================================================
// GET /api/admin/isms-manuals
// ISMS-P 통제항목 목록 조회
// Query params: domain, area, search, page, limit
// ============================================================
export async function GET(request: Request) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain') || '';
    const area = searchParams.get('area') || '';
    const search = searchParams.get('search') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));

    // Build where clause
    const where: Record<string, unknown> = {};

    if (domain) {
      where.domain = domain;
    }
    if (area) {
      where.area = area;
    }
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
          _count: {
            select: {
              gapAnalyses: true,
              ismsspecs: true,
              evaluations: true,
            },
          },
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

    // Build domain -> areas map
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
    console.error('[Admin ISMS Controls GET Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

// ============================================================
// POST /api/admin/isms-manuals
// 새 ISMS-P 통제항목 생성
// Body: { code, domain, area, title, description?, requirement?, objective?, keyChecks?, order? }
// ============================================================
export async function POST(request: Request) {
  const guard = await adminRouteGuard('POST');
  if (!guard.allowed) return guard.response!;

  try {
    const body = await request.json();
    const { code, domain, area, title, description, requirement, objective, keyChecks, order } = body;

    // Validate required fields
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

    // Check duplicate code
    const existing = await prisma.iSMSControl.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json({
        message: `이미 존재하는 통제항목 코드입니다: ${code}`,
      }, { status: 409 });
    }

    const control = await prisma.iSMSControl.create({
      data: {
        code,
        domain,
        area,
        title,
        description: description || null,
        requirement: requirement || null,
        objective: objective || null,
        keyChecks: keyChecks || null,
        order: order ?? 0,
      },
    });

    return NextResponse.json({ control, message: '통제항목이 생성되었습니다.' }, { status: 201 });
  } catch (error) {
    console.error('[Admin ISMS Controls POST Error]', error);
    return NextResponse.json({ message: '통제항목 생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

// ============================================================
// PUT /api/admin/isms-manuals
// ISMS-P 통제항목 수정
// Body: { id, code?, domain?, area?, title?, description?, requirement?, objective?, keyChecks?, order? }
// ============================================================
export async function PUT(request: Request) {
  const guard = await adminRouteGuard('PUT');
  if (!guard.allowed) return guard.response!;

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

    // If code is being changed, check for duplicates
    if (code && code !== existing.code) {
      const duplicateCode = await prisma.iSMSControl.findUnique({ where: { code } });
      if (duplicateCode) {
        return NextResponse.json({
          message: `이미 존재하는 통제항목 코드입니다: ${code}`,
        }, { status: 409 });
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
    console.error('[Admin ISMS Controls PUT Error]', error);
    return NextResponse.json({ message: '통제항목 수정 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

// ============================================================
// DELETE /api/admin/isms-manuals
// ISMS-P 통제항목 삭제
// Query params: id (필수)
// ============================================================
export async function DELETE(request: Request) {
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;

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

    // Check for related data before delete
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
    console.error('[Admin ISMS Controls DELETE Error]', error);
    return NextResponse.json({ message: '통제항목 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

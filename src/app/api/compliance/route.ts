import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const domain = searchParams.get('domain');
  const area = searchParams.get('area');
  const search = searchParams.get('search');
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = (page - 1) * limit;

  const where: Prisma.ISMSControlWhereInput = {};
  
  if (domain) {
    where.domain = { contains: domain, mode: 'insensitive' };
  }
  
  if (area) {
    where.area = { contains: area, mode: 'insensitive' };
  }
  
  if (search) {
    where.OR = [
      { code: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { objective: { contains: search, mode: 'insensitive' } },
      { requirement: { contains: search, mode: 'insensitive' } },
      { keyChecks: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.iSMSControl.findMany({
      where,
      orderBy: { order: 'asc' },
      skip: offset,
      take: limit,
      select: {
        id: true,
        code: true,
        domain: true,
        area: true,
        title: true,
        objective: true,
        description: true,
        requirement: true,
        keyChecks: true,
        order: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.iSMSControl.count({ where }),
  ]);

  return NextResponse.json({
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { code, domain, area, title, objective, description, requirement, keyChecks, order } = body;

  if (!code || !domain || !area || !title) {
    return NextResponse.json({ 
      message: '필수 항목을 모두 입력해주세요: code, domain, area, title' 
    }, { status: 400 });
  }

  // Check if code already exists
  const existing = await prisma.iSMSControl.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json({ 
      message: '이미 존재하는 통제항목 코드입니다.' 
    }, { status: 400 });
  }

  const item = await prisma.iSMSControl.create({
    data: {
      code,
      domain,
      area,
      title,
      objective: objective || null,
      description: description || null,
      requirement: requirement || null,
      keyChecks: keyChecks || null,
      order: order || 0,
    },
  });

  return NextResponse.json({ item, message: '통제항목이 생성되었습니다.' });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { id, code, domain, area, title, objective, description, requirement, keyChecks, order } = body;

  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  const updateData: Prisma.ISMSControlUpdateInput = {};
  
  if (code !== undefined) {
    const existing = await prisma.iSMSControl.findFirst({ 
      where: { code, id: { not: id } } 
    });
    if (existing) {
      return NextResponse.json({ 
        message: '이미 존재하는 통제항목 코드입니다.' 
      }, { status: 400 });
    }
    updateData.code = code;
  }
  
  if (domain !== undefined) updateData.domain = domain;
  if (area !== undefined) updateData.area = area;
  if (title !== undefined) updateData.title = title;
  if (objective !== undefined) updateData.objective = objective;
  if (description !== undefined) updateData.description = description;
  if (requirement !== undefined) updateData.requirement = requirement;
  if (keyChecks !== undefined) updateData.keyChecks = keyChecks;
  if (order !== undefined) updateData.order = order;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ message: '변경할 내용이 없습니다.' }, { status: 400 });
  }

  const item = await prisma.iSMSControl.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json({ item, message: '통제항목이 수정되었습니다.' });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  // Soft delete - mark as archived (add archived field later)
  // For now, just delete the item
  await prisma.iSMSControl.delete({ where: { id } });

  return NextResponse.json({ message: '통제항목이 삭제되었습니다.' });
}
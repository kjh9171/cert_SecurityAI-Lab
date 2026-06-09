import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import type { Plan } from '@prisma/client';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await req.json();
    const { name, slug, description } = body;

    if (!name || !slug) {
      return NextResponse.json({ message: '조직명과 슬러그는 필수입니다.' }, { status: 400 });
    }

    // Check if slug is already taken
    const existingOrg = await prisma.organization.findUnique({ where: { slug } });
    if (existingOrg) {
      return NextResponse.json({ message: '이미 사용 중인 슬러그입니다.' }, { status: 409 });
    }

    const org = await prisma.organization.create({
      data: {
        name,
        slug,
        description,
        ownerId: session.user.id,
        plan: session.user.plan as Plan,
      },
    });

    // Add owner as OWNER member
    await prisma.organizationMember.create({
      data: {
        organizationId: org.id,
        userId: session.user.id,
        role: 'OWNER',
      },
    });

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch (error) {
    console.error('[Create Organization Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const orgs = await prisma.organization.findMany({
      where: {
        members: {
          some: { userId: session.user.id },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        _count: { select: { assets: true, scans: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ organizations: orgs });
  } catch (error) {
    console.error('[Get Organizations Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
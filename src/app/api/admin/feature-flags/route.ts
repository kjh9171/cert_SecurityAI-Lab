import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const flags = await prisma.featureFlag.findMany({
      orderBy: { key: 'asc' },
    });

    return NextResponse.json({ flags });
  } catch (error) {
    console.error('[Get Feature Flags Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const body = await req.json();
    const { key, name, description, enabled, plans } = body;

    if (!key || !name) {
      return NextResponse.json({ message: '키와 이름은 필수입니다.' }, { status: 400 });
    }

    const flag = await prisma.featureFlag.create({
      data: {
        key,
        name,
        description,
        enabled: enabled ?? false,
        plans: plans ?? [],
      },
    });

    return NextResponse.json({ flag }, { status: 201 });
  } catch (error) {
    console.error('[Create Feature Flag Error]', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json({ message: '이미 존재하는 키입니다.' }, { status: 409 });
    }
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const body = await req.json();
    const { id, key, name, description, enabled, plans } = body;

    if (!id) {
      return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
    }

    const flag = await prisma.featureFlag.update({
      where: { id },
      data: {
        ...(key && { key }),
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(enabled !== undefined && { enabled }),
        ...(plans !== undefined && { plans }),
      },
    });

    return NextResponse.json({ flag });
  } catch (error) {
    console.error('[Update Feature Flag Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
    }

    await prisma.featureFlag.delete({ where: { id } });

    return NextResponse.json({ message: '기능 플래그가 삭제되었습니다.' });
  } catch (error) {
    console.error('[Delete Feature Flag Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
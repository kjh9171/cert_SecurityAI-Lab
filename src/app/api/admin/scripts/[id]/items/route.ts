import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const severity = searchParams.get('severity');

  const where: Prisma.ScriptCheckItemWhereInput = { scriptId: params.id };
  if (category) where.category = category;
  if (severity) where.severity = severity;

  try {
    const items = await prisma.scriptCheckItem.findMany({
      where,
      orderBy: [{ category: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }],
    });

    const categories = await prisma.scriptCheckItem.groupBy({
      by: ['category'],
      where: { scriptId: params.id },
      _count: { id: true },
    });

    return NextResponse.json({ items, categories });
  } catch (error) {
    console.error('[Script Items GET Error]', error);
    return NextResponse.json({ message: '점검 항목을 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { category, checkName, description, command, expectedResult, severity, remediation, order } = body;

  if (!category || !checkName) {
    return NextResponse.json({ message: '필수 항목을 입력해주세요: category, checkName' }, { status: 400 });
  }

  try {
    // Verify the script exists
    const script = await prisma.scanScript.findUnique({ where: { id: params.id } });
    if (!script) {
      return NextResponse.json({ message: '스크립트를 찾을 수 없습니다.' }, { status: 404 });
    }

    const maxOrder = await prisma.scriptCheckItem.aggregate({
      where: { scriptId: params.id },
      _max: { order: true },
    });

    const item = await prisma.scriptCheckItem.create({
      data: {
        scriptId: params.id,
        category,
        checkName,
        description: description || null,
        command: command || null,
        expectedResult: expectedResult || null,
        severity: severity || 'medium',
        remediation: remediation || null,
        order: order ?? (maxOrder._max.order ?? -1) + 1,
      },
    });

    return NextResponse.json({ item, message: '점검 항목이 추가되었습니다.' });
  } catch (error) {
    console.error('[Script Items POST Error]', error);
    return NextResponse.json({ message: '점검 항목 추가 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

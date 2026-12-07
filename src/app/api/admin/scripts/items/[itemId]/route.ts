import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function PATCH(
  req: Request,
  { params }: { params: { itemId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const body = await req.json();
  const { category, checkName, description, command, expectedResult, severity, remediation, order, isActive } = body;

  try {
    const item = await prisma.scriptCheckItem.findUnique({ where: { id: params.itemId } });
    if (!item) {
      return NextResponse.json({ message: '점검 항목을 찾을 수 없습니다.' }, { status: 404 });
    }

    const updateData: Prisma.ScriptCheckItemUpdateInput = {};
    if (category !== undefined) updateData.category = category;
    if (checkName !== undefined) updateData.checkName = checkName;
    if (description !== undefined) updateData.description = description;
    if (command !== undefined) updateData.command = command;
    if (expectedResult !== undefined) updateData.expectedResult = expectedResult;
    if (severity !== undefined) updateData.severity = severity;
    if (remediation !== undefined) updateData.remediation = remediation;
    if (order !== undefined) updateData.order = order;
    if (isActive !== undefined) updateData.isActive = isActive;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ message: '변경할 내용이 없습니다.' }, { status: 400 });
    }

    const updated = await prisma.scriptCheckItem.update({
      where: { id: params.itemId },
      data: updateData,
    });

    return NextResponse.json({ item: updated, message: '점검 항목이 수정되었습니다.' });
  } catch (error) {
    console.error('[Script Item PATCH Error]', error);
    return NextResponse.json({ message: '점검 항목 수정 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { itemId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const item = await prisma.scriptCheckItem.findUnique({ where: { id: params.itemId } });
    if (!item) {
      return NextResponse.json({ message: '점검 항목을 찾을 수 없습니다.' }, { status: 404 });
    }

    await prisma.scriptCheckItem.delete({ where: { id: params.itemId } });

    return NextResponse.json({ message: '점검 항목이 삭제되었습니다.' });
  } catch (error) {
    console.error('[Script Item DELETE Error]', error);
    return NextResponse.json({ message: '점검 항목 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

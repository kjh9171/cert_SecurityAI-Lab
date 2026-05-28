import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function DELETE(
  req: Request,
  {
    params,
  }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  
  // Admin-only access check
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json(
      { message: '관리자 권한 필요' },
      { status: 403 }
    );
  }

  const { id } = params;

  // Validate notice exists (optional - prevents deleting non-existent notices)
  const existingNotice = await prisma.notice.findUnique({
    where: { id },
  });

  if (!existingNotice) {
    return NextResponse.json(
      { message: '존재하지 않는 공지사항입니다' },
      { status: 404 }
    );
  }

  // Soft delete: set isPublished to false and record deletedAt timestamp
  const deletedNotice = await prisma.notice.update({
    where: { id },
    data: {
      isPublished: false,
      deletedAt: new Date(),
    },
  });

  return NextResponse.json(
    { message: '공지사항이 삭제되었습니다.' }
  );
}
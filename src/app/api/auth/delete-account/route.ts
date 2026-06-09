import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logActivity } from '@/lib/activity';

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const body = await req.json();
    const { password, confirmDeletion } = body;

    if (!password) {
      return NextResponse.json({ message: '비밀번호를 입력해주세요.' }, { status: 400 });
    }

    if (!confirmDeletion) {
      return NextResponse.json({ message: '계정 삭제 확인을 체크해주세요.' }, { status: 400 });
    }

    // Verify password
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { password: true, email: true, name: true },
    });

    if (!user || !user.password) {
      return NextResponse.json({ message: '계정 정보를 찾을 수 없습니다.' }, { status: 404 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ message: '비밀번호가 일치하지 않습니다.' }, { status: 400 });
    }

    // Perform account deletion in a transaction
    // Note: Subscriptions are preserved (onDelete: Cascade is NOT set on Subscription relation)
    // Other user data will be cascade deleted due to onDelete: Cascade in schema
    await prisma.$transaction(async (tx) => {
      // Log the deletion activity before deleting user
      await tx.activityLog.create({
        data: {
          userId: session.user.id,
          type: 'ADMIN_ACTION',
          action: '계정 자진 탈퇴',
          target: `User: ${user.email}`,
        },
      });

      // Delete user - cascade will handle related data
      // Subscriptions are NOT cascade deleted (no onDelete: Cascade in schema)
      await tx.user.delete({
        where: { id: session.user.id },
      });
    });

    return NextResponse.json({ 
      message: '계정이 성공적으로 삭제되었습니다. 결제 내역은 법적 보관 의무에 따라 별도 보관됩니다.' 
    });
  } catch (error) {
    console.error('[Delete Account Error]', error);
    return NextResponse.json({ 
      message: '계정 삭제 중 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}
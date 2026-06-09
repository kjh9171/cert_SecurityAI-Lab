import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request, { params }: { params: { token: string } }) {
  try {
    const token = params.token;
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token },
      include: { organization: true },
    });

    if (!invitation) {
      return NextResponse.json({ message: '유효하지 않은 초대장입니다.' }, { status: 404 });
    }

    if (invitation.status !== 'PENDING') {
      return NextResponse.json({ message: '이미 처리된 초대장입니다.' }, { status: 400 });
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.organizationInvitation.update({
        where: { token },
        data: { status: 'EXPIRED' },
      });
      return NextResponse.json({ message: '만료된 초대장입니다.' }, { status: 400 });
    }

    return NextResponse.json({
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        organization: {
          id: invitation.organization.id,
          name: invitation.organization.name,
          slug: invitation.organization.slug,
        },
      },
    });
  } catch (error) {
    console.error('[Get Invitation Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { token: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    const token = params.token;
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token },
    });

    if (!invitation) {
      return NextResponse.json({ message: '유효하지 않은 초대장입니다.' }, { status: 404 });
    }

    if (invitation.status !== 'PENDING') {
      return NextResponse.json({ message: '이미 처리된 초대장입니다.' }, { status: 400 });
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.organizationInvitation.update({
        where: { token },
        data: { status: 'EXPIRED' },
      });
      return NextResponse.json({ message: '만료된 초대장입니다.' }, { status: 400 });
    }

    if (invitation.email !== session.user.email) {
      return NextResponse.json({ message: '이 초대장은 다른 이메일 주소로 발송되었습니다.' }, { status: 403 });
    }

    // Add user as member
    await prisma.organizationMember.create({
      data: {
        organizationId: invitation.organizationId,
        userId: session.user.id,
        role: invitation.role,
      },
    });

    // Update invitation status
    await prisma.organizationInvitation.update({
      where: { token },
      data: { status: 'ACCEPTED' },
    });

    return NextResponse.json({ message: '초대를 수락했습니다.' });
  } catch (error) {
    console.error('[Accept Invitation Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
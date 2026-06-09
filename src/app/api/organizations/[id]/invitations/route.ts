import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import { sendMail } from '@/lib/mailer';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const orgId = params.id;
    const body = await req.json();
    const { email, role = 'MEMBER' } = body;

    if (!email) {
      return NextResponse.json({ message: '이메일은 필수입니다.' }, { status: 400 });
    }

    // Check if user is member with admin/owner role
    const membership = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: session.user.id } },
    });

    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      return NextResponse.json({ message: '초대 권한이 없습니다.' }, { status: 403 });
    }

    // Check if already a member
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const existingMember = await prisma.organizationMember.findUnique({
        where: { organizationId_userId: { organizationId: orgId, userId: existingUser.id } },
      });
      if (existingMember) {
        return NextResponse.json({ message: '이미 조직 구성원입니다.' }, { status: 409 });
      }
    }

    // Check for existing pending invitation
    const existingInvite = await prisma.organizationInvitation.findFirst({
      where: { organizationId: orgId, email, status: 'PENDING' },
    });
    if (existingInvite) {
      return NextResponse.json({ message: '이미 초대장이 발송되었습니다.' }, { status: 409 });
    }

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await prisma.organizationInvitation.create({
      data: {
        organizationId: orgId,
        email,
        role,
        token,
        invitedById: session.user.id,
        expiresAt,
      },
    });

    // Send invitation email
    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    const inviteUrl = `${process.env.CLIENT_URL || 'http://localhost:3001'}/org/invite/${token}`;
    
    try {
      await sendMail(email, `[${org?.name || 'CERT SecurityAI Lab'}] 조직 초대`, `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #06B6D4;">조직 초대</h2>
          <p>${session.user.name || '관리자'}님이 ${org?.name || '조직'}에 초대했습니다.</p>
          <p>역할: ${role}</p>
          <p style="margin: 24px 0;">
            <a href="${inviteUrl}" style="background: #06B6D4; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
              초대 수락하기
            </a>
          </p>
          <p style="color: #666; font-size: 12px;">이 링크는 7일 후 만료됩니다.</p>
        </div>
      `);
    } catch (mailError) {
      console.warn('Failed to send invitation email:', mailError);
    }

    return NextResponse.json({ invitation }, { status: 201 });
  } catch (error) {
    console.error('[Create Invitation Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
    }

    const orgId = params.id;
    const invitations = await prisma.organizationInvitation.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ invitations });
  } catch (error) {
    console.error('[Get Invitations Error]', error);
    return NextResponse.json({ message: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
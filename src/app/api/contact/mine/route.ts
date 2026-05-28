import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
  }

  const inquiries = await prisma.inquiry.findMany({
    where: {
      OR: [
        { userId: session.user.id },
        { guestEmail: session.user.email },
      ],
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ inquiries });
}

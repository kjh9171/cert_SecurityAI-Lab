import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
       select: {
         id: true, name: true, email: true, role: true, planType: true,
         company: true, phone: true, createdAt: true,
       },
    });

    if (!user) {
      return NextResponse.json({ message: '사용자 없음' }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('[User Profile Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  try {
    const { name, company, phone } = await req.json();
    const data: Record<string, string> = {};
    if (name !== undefined) data.name = name;
    if (company !== undefined) data.company = company;
    if (phone !== undefined) data.phone = phone;

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: { id: true, name: true, email: true, company: true, phone: true },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error('[User Update Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}

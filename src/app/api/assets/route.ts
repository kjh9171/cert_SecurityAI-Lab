import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const assets = await prisma.asset.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: true,
    },
  });

  return NextResponse.json({ assets });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

   const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (user?.plan === 'FREE') {
    const count = await prisma.asset.count({ where: { userId: session.user.id } });
    if (count >= 1) {
      return NextResponse.json({ message: 'Free 플랜은 자산 1개까지 등록 가능합니다. 업그레이드하세요.' }, { status: 403 });
    }
  }

  const {
    name,
    type,
    address,
    description,
    location,
    os,
    tags,
    managerName,
    responsiblePerson,
    serverAdmin,
    ipAddresses,
    networkZone,
  } = await req.json();
  if (!name || !type || !address) {
    return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
  }

  const asset = await prisma.asset.create({
    data: {
      userId: session.user.id,
      name,
      type,
      address,
      description: description || null,
      location: location || null,
      os: os || null,
      tags: tags || null,
      managerName: managerName || null,
      responsiblePerson: responsiblePerson || null,
      serverAdmin: serverAdmin || null,
      ipAddresses: ipAddresses || null,
      networkZone: networkZone || null,
    },
  });

  return NextResponse.json({ asset });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const {
    id,
    name,
    type,
    address,
    description,
    location,
    os,
    tags,
    status,
    managerName,
    responsiblePerson,
    serverAdmin,
    ipAddresses,
    networkZone,
  } = await req.json();
  if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });

  const asset = await prisma.asset.update({
    where: { id, userId: session.user.id },
    data: {
      name,
      type,
      address,
      description,
      location,
      os,
      tags,
      status,
      managerName,
      responsiblePerson,
      serverAdmin,
      ipAddresses,
      networkZone,
    },
  });

  return NextResponse.json({ asset });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });

  await prisma.asset.delete({ where: { id, userId: session.user.id } });
  return NextResponse.json({ success: true });
}

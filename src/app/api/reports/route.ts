import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const assetId = searchParams.get('assetId');

  const where: Record<string, unknown> = { userId: session.user.id };
  if (assetId) where.assetId = assetId;

  const reports = await prisma.report.findMany({
    where,
    include: { asset: { select: { name: true, type: true, address: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ reports });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const { title, type, content, assetId, status, version } = await req.json();
  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
  }

  const report = await prisma.report.create({
    data: {
      userId: session.user.id,
      title,
      type: type || 'summary',
      content,
      assetId: assetId || null,
      status: status || 'draft',
      version: version || '1.0',
    },
    include: { asset: { select: { name: true, type: true, address: true } } },
  });

  return NextResponse.json({ report });
}

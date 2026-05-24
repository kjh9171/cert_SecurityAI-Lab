import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const notices = await prisma.notice.findMany({
    where: {
      isPublished: true,
    },
    orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json({ notices });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한 필요' }, { status: 403 });
  }

  const { title, content, type, videoUrl, pinned } = await req.json();
  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
  }

  const noticeData: any = {
    title,
    content,
    type: type || 'GENERAL',
    pinned: pinned || false,
    createdBy: session.user.id,
  };
  if (type === 'VIDEO' && videoUrl) {
    noticeData.videoUrl = videoUrl;
  }

  const notice = await prisma.notice.create({ data: noticeData });

  return NextResponse.json({ notice });
}

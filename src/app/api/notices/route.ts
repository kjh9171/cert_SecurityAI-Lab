import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const now = new Date();
    const notices = await prisma.notice.findMany({
      where: {
        isPublished: true,
        deletedAt: null,
        OR: [
          { startDate: null },
          { startDate: { lte: now } },
        ],
        AND: [
          {
            OR: [
              { endDate: null },
              { endDate: { gte: now } },
            ],
          },
        ],
      },
      include: {
        attachments: {
          select: { id: true, fileName: true, fileSize: true, mimeType: true, fileUrl: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });
    return NextResponse.json({ notices });
  } catch (error) {
    console.error('Notices fetch error:', error);
    return NextResponse.json(
      { notices: [], error: '공지사항을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한 필요' }, { status: 403 });
  }

  const { title, content, type, videoUrl, pinned, startDate, endDate, isPublished } = await req.json();
  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
  }

  const noticeData: any = {
    title,
    content,
    type: type || 'GENERAL',
    pinned: pinned || false,
    createdBy: session.user.id,
    isPublished: isPublished !== undefined ? isPublished : true,
  };
  if (type === 'VIDEO' && videoUrl) {
    noticeData.videoUrl = videoUrl;
  }
  if (startDate) noticeData.startDate = new Date(startDate);
  if (endDate) noticeData.endDate = new Date(endDate);

  const notice = await prisma.notice.create({ data: noticeData });

  return NextResponse.json({ notice });
}

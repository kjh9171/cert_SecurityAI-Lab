import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import * as fs from 'fs/promises';
import * as path from 'path';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const attachments = await prisma.noticeAttachment.findMany({
      where: { noticeId: id },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ attachments });
  } catch (error) {
    console.error('Attachments fetch error:', error);
    return NextResponse.json({ attachments: [], error: '첨부파일을 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const searchParams = new URL(req.url).searchParams;
    const attachmentId = searchParams.get('attachmentId');
    if (!attachmentId) {
      return NextResponse.json({ error: 'attachmentId가 필요합니다.' }, { status: 400 });
    }

    const attachment = await prisma.noticeAttachment.findUnique({
      where: { id: attachmentId },
    });

    if (!attachment) {
      return NextResponse.json({ error: '존재하지 않는 첨부파일입니다.' }, { status: 404 });
    }

    if (attachment.noticeId !== params.id) {
      return NextResponse.json({ error: '첨부파일이 해당 공지사항에 속하지 않습니다.' }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), 'public', attachment.fileUrl);
    try {
      await fs.unlink(filePath);
    } catch {
      // File may already be deleted
    }

    await prisma.noticeAttachment.delete({ where: { id: attachmentId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Attachment delete error:', error);
    return NextResponse.json({ error: '첨부파일 삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

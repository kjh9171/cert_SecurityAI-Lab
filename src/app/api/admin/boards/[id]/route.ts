import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendInquiryReplyNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// PUT: 게시물 정보 수정 (제목, 내용, 카테고리, 공개여부, 고정여부)
export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { title, content, category, isPinned, isPublic, publishStartAt, publishEndAt } = body;
    const id = params.id;

    if (!id) {
      return NextResponse.json({ error: '게시물 ID가 필요합니다' }, { status: 400 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const postCategory = validCategories.includes(category) ? category : 'NOTICE';

    const post = await prisma.board.update({
      where: { id },
      data: {
        title,
        content,
        category: postCategory,
        isPinned,
        isPublic,
        publishStartAt: publishStartAt ? new Date(publishStartAt) : null,
        publishEndAt: publishEndAt ? new Date(publishEndAt) : null,
      },
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error('Failed to update board post:', error);
    return NextResponse.json({ error: '게시물 수정 실패' }, { status: 500 });
  }
}

// PATCH: 게시물 일부 수정 (답변, 연락처, 공개여부, 고정여부 등)
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const id = params.id;

    if (!id) {
      return NextResponse.json({ error: '게시물 ID가 필요합니다' }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    if (body.reply !== undefined) updateData.reply = body.reply;
    if (body.contactEmail !== undefined) updateData.contactEmail = body.contactEmail;
    if (body.isPublic !== undefined) updateData.isPublic = body.isPublic;
    if (body.isPinned !== undefined) updateData.isPinned = body.isPinned;
    if (body.publishStartAt !== undefined) updateData.publishStartAt = body.publishStartAt ? new Date(body.publishStartAt) : null;
    if (body.publishEndAt !== undefined) updateData.publishEndAt = body.publishEndAt ? new Date(body.publishEndAt) : null;

    const post = await prisma.board.update({
      where: { id },
      data: updateData,
      include: { author: true },
    });

    // 답변 등록 시 텔레그램 알림
    if (body.reply !== undefined && body.reply) {
      const author = post.author;
      sendInquiryReplyNotification(
        author.email,
        author.name || '미지정',
        post.title,
        post.id,
        body.reply
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error('Failed to update board post:', error);
    return NextResponse.json({ error: '게시물 수정 실패' }, { status: 500 });
  }
}

// DELETE: 게시물 삭제
export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const id = params.id;

    if (!id) {
      return NextResponse.json({ error: '게시물 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.board.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '게시물이 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete board post:', error);
    return NextResponse.json({ error: '게시물 삭제 실패' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: 개별 게시글 조회 (QNA는 작성자+관리자만)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const { id } = await params;

    const post = await prisma.board.findUnique({
      where: { id },
      include: {
        author: { select: { name: true, email: true } },
        attachments: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!post) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다' }, { status: 404 });
    }

    const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN';
    const isOwner = session?.user?.id === post.userId;

    // QNA 비공개 글: 작성자 또는 관리자만 열람 가능 (NOTICE는 공개)
    if (post.category === 'QNA' && !post.isPublic && !isAdmin && !isOwner) {
      if (!session?.user?.id) {
        return NextResponse.json({ error: '접근 권한이 없습니다' }, { status: 403 });
      }
    }

    return NextResponse.json({
      id: post.id,
      title: post.title,
      content: post.content,
      authorName: post.author?.name || '알 수 없음',
      authorEmail: post.author?.email || '',
      category: post.category,
      isPinned: post.isPinned,
      isPublic: post.isPublic,
      viewCount: post.viewCount,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
      reply: post.reply,
      contactEmail: post.contactEmail,
      userId: post.userId,
      attachments: post.attachments.map(a => ({
        id: a.id,
        fileName: a.fileName,
        originalName: a.originalName,
        fileSize: a.fileSize,
        mimeType: a.mimeType,
        fileKey: a.fileKey,
        isImage: a.isImage,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Failed to fetch board post:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

// PUT: 게시글 수정 (작성자 또는 관리자)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, content, category, isPinned, isPublic, reply, contactEmail } = body;

    const post = await prisma.board.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다' }, { status: 404 });
    }

    const isAdmin = session.user.role === 'ADMIN' || session.user.role === 'SUPER_ADMIN';
    const isOwner = session.user.id === post.userId;

    // 작성자 또는 관리자만 수정 가능
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: '수정 권한이 없습니다' }, { status: 403 });
    }

    const validCategories = ['NOTICE', 'FAQ', 'QNA', 'REVIEW'];
    const postCategory = category && validCategories.includes(category) ? category : post.category;

    const updateData: Record<string, any> = {};
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    updateData.category = postCategory;
    if (isPinned !== undefined) updateData.isPinned = isPinned;
    if (isPublic !== undefined) updateData.isPublic = isPublic;
    if (reply !== undefined) updateData.reply = reply;
    if (contactEmail !== undefined) updateData.contactEmail = contactEmail;

    const updatedPost = await prisma.board.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updatedPost);
  } catch (error) {
    console.error('Failed to update board post:', error);
    return NextResponse.json({ error: '수정 실패' }, { status: 500 });
  }
}

// DELETE: 게시글 삭제 (작성자 또는 관리자)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id } = await params;

    const post = await prisma.board.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다' }, { status: 404 });
    }

    const isAdmin = session.user.role === 'ADMIN' || session.user.role === 'SUPER_ADMIN';
    const isOwner = session.user.id === post.userId;

    // 작성자 또는 관리자만 삭제 가능
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: '삭제 권한이 없습니다' }, { status: 403 });
    }

    await prisma.board.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '게시글이 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete board post:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}

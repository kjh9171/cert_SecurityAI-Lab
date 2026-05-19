import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendBoardInquiryNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await auth();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN';
    const userId = session?.user?.id;

    const boards = await prisma.board.findMany({
      where: {
        OR: [
          { isPublic: true },
          { isPublic: false, userId: userId || '' },
          ...(isAdmin ? [{ isPublic: false }] : []),
        ],
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 100,
      include: {
        author: { select: { name: true, email: true } },
        attachments: { orderBy: { createdAt: 'asc' } },
      },
    });

    const mapped = boards
      .filter(b => {
        if (category && b.category !== category) return false;
        return true;
      })
      .map(b => ({
        id: b.id,
        title: b.title,
        content: b.content,
        authorName: b.author?.name || '알 수 없음',
        authorEmail: b.author?.email || '',
        category: b.category,
        isPinned: b.isPinned,
        isPublic: b.isPublic,
        viewCount: b.viewCount,
        createdAt: b.createdAt.toISOString(),
        reply: b.reply,
        contactEmail: b.contactEmail,
        userId: b.userId,
        attachments: b.attachments.map(a => ({
          id: a.id,
          fileName: a.fileName,
          originalName: a.originalName,
          fileSize: a.fileSize,
          mimeType: a.mimeType,
          fileKey: a.fileKey,
          isImage: a.isImage,
          createdAt: a.createdAt.toISOString(),
        })),
      }));

    return NextResponse.json(mapped);
  } catch (error) {
    console.error('Failed to fetch boards:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const formData = await request.formData();
    const title = formData.get('title') as string;
    const content = formData.get('content') as string;
    const category = (formData.get('category') as string) || 'QNA';
    const isPublicParam = formData.get('isPublic');
    const files = formData.getAll('files') as File[];

    if (!title || !content) {
      return NextResponse.json({ error: '제목과 내용은 필수입니다' }, { status: 400 });
    }

    const validCategories = ['QNA', 'REVIEW'];
    const finalCategory = validCategories.includes(category) ? category : 'QNA';

    let finalIsPublic: boolean;
    if (isPublicParam !== undefined && isPublicParam !== null) {
      finalIsPublic = isPublicParam === 'true';
    } else {
      finalIsPublic = finalCategory === 'REVIEW';
    }

    const post = await prisma.board.create({
      data: {
        userId: session.user.id,
        title,
        content,
        category: finalCategory,
        isPublic: finalIsPublic,
        isPinned: false,
      },
    });

    if (files && files.length > 0) {
      const { mkdir, writeFile } = await import('fs/promises');
      const { join } = await import('path');
      const { randomUUID } = await import('crypto');

      for (const file of files) {
        if (!(file instanceof File)) continue;

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const ext = file.name.split('.').pop() || '';
        const fileName = `${randomUUID()}.${ext}`;
        const uploadDir = join(process.cwd(), 'public', 'uploads', 'boards');
        await mkdir(uploadDir, { recursive: true });

        const filePath = join(uploadDir, fileName);
        await writeFile(filePath, buffer);

        const isImage = file.type.startsWith('image/');

        await prisma.boardAttachment.create({
          data: {
            boardId: post.id,
            userId: session.user.id,
            fileName,
            originalName: file.name,
            fileSize: file.size,
            mimeType: file.type,
            fileKey: `/uploads/boards/${fileName}`,
            isImage,
          },
        });
      }
    }

    if (finalCategory === 'QNA') {
      sendBoardInquiryNotification(
        session.user.email || '',
        session.user.name || '사용자',
        title,
        post.id
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error('Failed to create post:', error);
    return NextResponse.json({ error: '작성 실패' }, { status: 500 });
  }
}

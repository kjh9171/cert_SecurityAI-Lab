import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const manuals = await prisma.operationManual.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ manuals });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id, title, content, version, status } = await req.json();

  if (!title || !content) {
    return NextResponse.json({ message: '제목과 내용을 입력해주세요.' }, { status: 400 });
  }

  try {
    let manual;
    if (id) {
      manual = await prisma.operationManual.update({
        where: { id, userId: session.user.id },
        data: { title, content, version: version || '1.0', status: status || 'draft' },
      });
    } else {
      manual = await prisma.operationManual.create({
        data: {
          userId: session.user.id,
          title,
          content,
          version: version || '1.0',
          status: status || 'draft',
        },
      });
    }

    return NextResponse.json({ manual });
  } catch (error) {
    return NextResponse.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id, status, title, content, domain, area } = await req.json();

  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  try {
    const data: Record<string, unknown> = {};
    if (status) data.status = status;
    if (title) data.title = title;
    if (content) data.content = content;
    if (domain) data.domain = domain;
    if (area) data.area = area;

    // If submitting for review, increment version
    if (status === 'submitted') {
      const current = await prisma.operationManual.findUnique({ where: { id } });
      if (current) {
        const verParts = current.version.split('.');
        const major = parseInt(verParts[0]) || 1;
        const minor = parseInt(verParts[1] || '0') + 1;
        data.version = `${major}.${minor}`;
      }
    }

    const manual = await prisma.operationManual.update({
      where: { id, userId: session.user.id },
      data,
    });

    // If submitted, create notification
    if (status === 'submitted') {
      try {
        const { notifySpecSubmitted } = await import('@/lib/notifications');
        await notifySpecSubmitted(session.user.id, id, manual.title);
      } catch { /* notification is best-effort */ }
    }

    return NextResponse.json({ manual });
  } catch (error) {
    return NextResponse.json({
      message: '수정 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ message: 'ID가 필요합니다.' }, { status: 400 });
  }

  try {
    await prisma.operationManual.delete({
      where: { id, userId: session.user.id },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ message: '삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

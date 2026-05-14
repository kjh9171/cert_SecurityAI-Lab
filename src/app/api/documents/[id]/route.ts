import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { id } = await params;
    const doc = await prisma.document.findUnique({
      where: { id },
      include: { report: true },
    });
    if (!doc) {
      return NextResponse.json({ error: '문서를 찾을 수 없습니다' }, { status: 404 });
    }
    if (doc.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '접근 권한이 없습니다' }, { status: 403 });
    }

    return NextResponse.json({ document: doc });
  } catch (error) {
    console.error('Failed to fetch document:', error);
    return NextResponse.json({ error: '문서 조회 실패' }, { status: 500 });
  }
}

export async function PATCH(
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
    const { title, content } = body;

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: '문서를 찾을 수 없습니다' }, { status: 404 });
    }
    if (doc.userId !== session.user.id) {
      return NextResponse.json({ error: '수정 권한이 없습니다' }, { status: 403 });
    }

    const updateData: any = {};
    if (title) updateData.title = title;

    if (content) {
      const existingContent = typeof doc.content === 'string'
        ? JSON.parse(doc.content)
        : doc.content;

      const mergedContent = {
        ...existingContent,
        ...content,
        metadata: {
          ...(existingContent.metadata || {}),
          ...(content.metadata || {}),
          documentVersion: incrementVersion(
            (existingContent.metadata?.documentVersion || '1.0')
          ),
          lastModifiedAt: new Date().toISOString(),
          modifiedBy: session.user.name || session.user.email || 'unknown',
        },
      };

      updateData.content = mergedContent;
    }

    const updated = await prisma.document.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update document:', error);
    return NextResponse.json({ error: '문서 수정 실패' }, { status: 500 });
  }
}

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

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: '문서를 찾을 수 없습니다' }, { status: 404 });
    }
    if (doc.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '삭제 권한이 없습니다' }, { status: 403 });
    }

    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete document:', error);
    return NextResponse.json({ error: '문서 삭제 실패' }, { status: 500 });
  }
}

function incrementVersion(version: string): string {
  const parts = version.split('.').map(Number);
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    parts[1] += 1;
    if (parts[1] >= 10) { parts[0] += 1; parts[1] = 0; }
    return `${parts[0]}.${parts[1]}`;
  }
  return '1.0';
}

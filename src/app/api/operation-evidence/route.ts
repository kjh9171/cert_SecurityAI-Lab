import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

export const dynamic = 'force-dynamic';

const EVIDENCE_DIR = join(process.cwd(), 'public', 'evidence');

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const statementId = formData.get('statementId') as string;
    const year = parseInt(formData.get('year') as string || '2026');
    const description = formData.get('description') as string;

    if (!file || !statementId) {
      return NextResponse.json({ error: '파일과 statementId가 필요합니다' }, { status: 400 });
    }

    const statement = await prisma.operationStatement.findUnique({
      where: { id: statementId },
    });

    if (!statement || statement.userId !== session.user.id) {
      return NextResponse.json({ error: '잘못된 접근' }, { status: 403 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    const filename = `${randomUUID()}${ext}`;

    await mkdir(EVIDENCE_DIR, { recursive: true });
    const filepath = join(EVIDENCE_DIR, filename);
    await writeFile(filepath, buffer);

    const evidence = await prisma.operationEvidence.create({
      data: {
        statementId,
        userId: session.user.id,
        fileName: file.name,
        fileKey: `/evidence/${filename}`,
        fileSize: buffer.length,
        mimeType: file.type,
        year,
        description,
      },
    });

    return NextResponse.json({ evidence }, { status: 201 });
  } catch (error) {
    console.error('Failed to upload evidence:', error);
    return NextResponse.json({ error: '업로드 실패' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const statementId = searchParams.get('statementId');
    const year = searchParams.get('year');

    const where: any = { userId: session.user.id };
    if (statementId) where.statementId = statementId;
    if (year) where.year = parseInt(year);

    const evidences = await prisma.operationEvidence.findMany({
      where,
      orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ evidences });
  } catch (error) {
    console.error('Failed to fetch evidences:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID 필요' }, { status: 400 });
    }

    const evidence = await prisma.operationEvidence.findUnique({ where: { id } });
    if (!evidence || evidence.userId !== session.user.id) {
      return NextResponse.json({ error: '잘못된 접근' }, { status: 403 });
    }

    await prisma.operationEvidence.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete evidence:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}

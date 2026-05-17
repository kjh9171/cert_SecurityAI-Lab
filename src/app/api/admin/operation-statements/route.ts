import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function checkAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') return null;
  return { session, user };
}

// GET: 모든 운영명세서 조회 (사용자별 필터링 지원)
export async function GET(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (userId) {
      // 특정 사용자의 운영명세서 조회
      const statements = await prisma.operationStatement.findMany({
        where: { userId },
        orderBy: [{ field: 'asc' }, { item: 'asc' }, { detail: 'asc' }],
      });
      return NextResponse.json({ statements });
    }

    // 모든 운영명세서 조회
    const statements = await prisma.operationStatement.findMany({
      orderBy: [{ field: 'asc' }, { item: 'asc' }, { detail: 'asc' }],
    });

    return NextResponse.json({ statements });
  } catch (error) {
    console.error('Failed to fetch statements:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

// POST: 운영명세서 추가
export async function POST(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { field, item, detail, description, year } = body;

    if (!field || !item || !detail || !description) {
      return NextResponse.json({ error: '필수 필드 누락' }, { status: 400 });
    }

    const statement = await prisma.operationStatement.create({
      data: {
        userId: admin.user.id,
        field,
        item,
        detail,
        description,
        year: year || 2026,
      },
    });

    return NextResponse.json({ statement }, { status: 201 });
  } catch (error) {
    console.error('Failed to create statement:', error);
    return NextResponse.json({ error: '생성 실패' }, { status: 500 });
  }
}

// PUT: 운영명세서 수정
export async function PUT(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, field, item, detail, description, operationStatus, certType, operationDetail, nonSelectReason, relatedDocs, evidenceRecord, year } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID 필요' }, { status: 400 });
    }

    const statement = await prisma.operationStatement.update({
      where: { id },
      data: { field, item, detail, description, operationStatus, certType, operationDetail, nonSelectReason, relatedDocs, evidenceRecord, year },
    });

    return NextResponse.json({ statement });
  } catch (error) {
    console.error('Failed to update statement:', error);
    return NextResponse.json({ error: '수정 실패' }, { status: 500 });
  }
}

// DELETE: 운영명세서 삭제
export async function DELETE(request: Request) {
  try {
    const admin = await checkAdmin();
    if (!admin) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID 필요' }, { status: 400 });
    }

    await prisma.operationStatement.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete statement:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}

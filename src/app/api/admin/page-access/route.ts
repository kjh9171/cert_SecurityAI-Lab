// ============================================================
// /api/admin/page-access — 관리자 페이지 접근 오버라이드 CRUD API
// 관리자가 특정 사용자의 페이지 접근 권한을 플랜과 무관하게
// 허용(ALLOW) 또는 차단(DENY)할 수 있도록 한다.
// ============================================================
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

// ============================================================
// GET: 전체 페이지 접근 오버라이드 목록 조회
// 사용자 정보(이름, 이메일, 플랜)를 포함하여 반환한다.
// ============================================================
export async function GET() {
  try {
    // 관리자 권한 확인
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    // 모든 오버라이드를 사용자 정보와 함께 조회 (최신순)
    const overrides = await prisma.pageAccessOverride.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, plan: true } },
      },
    });

    return NextResponse.json({ overrides });
  } catch (error) {
    console.error('[PageAccess GET Error]', error);
    return NextResponse.json({ message: '조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

// ============================================================
// POST: 새 페이지 접근 오버라이드 생성 또는 업데이트
// 동일 사용자+페이지 조합이 이미 있으면 업데이트(Upsert)
// ============================================================
export async function POST(req: Request) {
  try {
    // 관리자 권한 확인
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const body = await req.json();
    const { userId, pagePath, access, reason, expiresAt } = body;

    // 필수 값 검증
    if (!userId || !pagePath || !access) {
      return NextResponse.json(
        { message: '필수 항목(userId, pagePath, access)이 누락되었습니다.' },
        { status: 400 }
      );
    }

    // access 값 검증 (ALLOW 또는 DENY만 허용)
    if (!['ALLOW', 'DENY'].includes(access)) {
      return NextResponse.json({ message: 'access는 ALLOW 또는 DENY만 가능합니다.' }, { status: 400 });
    }

    // 대상 사용자 존재 확인
    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return NextResponse.json({ message: '대상 사용자를 찾을 수 없습니다.' }, { status: 404 });
    }

    // expiresAt 문자열 → Date 변환 (제공된 경우)
    const expiresAtDate = expiresAt ? new Date(expiresAt) : null;

    // Upsert: 동일 사용자+페이지 조합이 있으면 업데이트, 없으면 생성
    const override = await prisma.pageAccessOverride.upsert({
      where: { userId_pagePath: { userId, pagePath } },
      update: { access, reason, expiresAt: expiresAtDate },
      create: { userId, pagePath, access, reason, expiresAt: expiresAtDate },
    });

    return NextResponse.json({ override, message: '저장되었습니다.' });
  } catch (error) {
    console.error('[PageAccess POST Error]', error);
    return NextResponse.json({ message: '저장 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

// ============================================================
// DELETE: 페이지 접근 오버라이드 삭제
// query param: ?id=overrideId
// ============================================================
export async function DELETE(req: Request) {
  try {
    // 관리자 권한 확인
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ message: '삭제할 항목 ID가 필요합니다.' }, { status: 400 });
    }

    // 존재 확인 후 삭제
    const existing = await prisma.pageAccessOverride.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: '해당 항목을 찾을 수 없습니다.' }, { status: 404 });
    }

    await prisma.pageAccessOverride.delete({ where: { id } });

    return NextResponse.json({ message: '삭제되었습니다.' });
  } catch (error) {
    console.error('[PageAccess DELETE Error]', error);
    return NextResponse.json({ message: '삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

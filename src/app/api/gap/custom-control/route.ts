import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';

// GET: 커스텀 통제항목 목록 조회
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const controls = await prisma.iSMSControl.findMany({
    where: { code: { startsWith: 'CUSTOM-' } },
    orderBy: { order: 'asc' },
  });

  return NextResponse.json({ controls });
}

// POST: 커스텀 통제항목 생성
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '커스텀 통제항목은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const body = await req.json();
  const { code, domain, area, title, description, requirement, objective, keyChecks } = body;

  if (!code || !domain || !area || !title) {
    return NextResponse.json({ message: '필수 항목이 누락되었습니다 (code, domain, area, title).' }, { status: 400 });
  }

  // CUSTOM- 접두사 확인
  const customCode = code.startsWith('CUSTOM-') ? code : `CUSTOM-${code}`;

  // 중복 코드 검사
  const existing = await prisma.iSMSControl.findUnique({ where: { code: customCode } });
  if (existing) {
    return NextResponse.json({ message: '이미 존재하는 코드입니다.' }, { status: 409 });
  }

  // 최대 order 조회
  const maxOrder = await prisma.iSMSControl.aggregate({ _max: { order: true } });
  const nextOrder = (maxOrder._max.order || 0) + 1;

  const control = await prisma.iSMSControl.create({
    data: {
      code: customCode,
      domain,
      area,
      title,
      description: description || null,
      requirement: requirement || null,
      objective: objective || null,
      keyChecks: keyChecks || null,
      order: nextOrder,
    },
  });

  return NextResponse.json({ control }, { status: 201 });
}

// DELETE: 커스텀 통제항목 삭제
export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.json({ message: '코드가 필요합니다.' }, { status: 400 });
  }

  // CUSTOM- 통제항목만 삭제 허용
  if (!code.startsWith('CUSTOM-')) {
    return NextResponse.json({ message: '커스텀 통제항목만 삭제할 수 있습니다.' }, { status: 403 });
  }

  const existing = await prisma.iSMSControl.findUnique({ where: { code } });
  if (!existing) {
    return NextResponse.json({ message: '해당 통제항목을 찾을 수 없습니다.' }, { status: 404 });
  }

  await prisma.iSMSControl.delete({ where: { code } });

  return NextResponse.json({ message: '삭제되었습니다.' });
}

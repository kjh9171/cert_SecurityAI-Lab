import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const answers = await prisma.checklistAnswer.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ answers });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { answers } = await req.json();

  if (!Array.isArray(answers)) {
    return NextResponse.json({ message: '올바른 형식이 아닙니다.' }, { status: 400 });
  }

  const results = [];
  for (const { question, answer, category } of answers) {
    const result = await prisma.checklistAnswer.upsert({
      where: {
        userId_question: {
          userId: session.user.id,
          question,
        },
      },
      update: { answer },
      create: {
        userId: session.user.id,
        question,
        answer,
        category,
      },
    });
    results.push(result);
  }

  return NextResponse.json({ message: '체크리스트가 저장되었습니다.', results });
}

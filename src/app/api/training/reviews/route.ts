import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const reviews = await prisma.trainingReview.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return NextResponse.json(reviews);
  } catch (error) {
    console.error('Failed to fetch training reviews:', error);
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { authorName, content, rating } = body;

    if (!authorName || typeof authorName !== 'string' || authorName.trim().length === 0) {
      return NextResponse.json({ error: '이름을 입력해주세요.' }, { status: 400 });
    }
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 });
    }
    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json({ error: '평점은 1~5 사이의 정수여야 합니다.' }, { status: 400 });
    }

    const review = await prisma.trainingReview.create({
      data: {
        authorName: authorName.trim(),
        content: content.trim(),
        rating: ratingNum,
      },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error('Failed to create training review:', error);
    return NextResponse.json({ error: '리뷰 등록에 실패했습니다.' }, { status: 500 });
  }
}

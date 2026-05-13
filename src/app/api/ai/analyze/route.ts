import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { analyzeContent } from '@/lib/ai-analyzer';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const user = await (await import('@/lib/prisma')).prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || user.planType === 'FREE') {
      return NextResponse.json({ error: 'STANDARD 이상 플랜 필요' }, { status: 403 });
    }

    const { content, filename } = await request.json();
    
    if (!content) {
      return NextResponse.json({ error: '분석할 내용 없음' }, { status: 400 });
    }

    const result = await analyzeContent(content, filename);
    
    return NextResponse.json({
      success: true,
      analysis: result,
    });
  } catch (error) {
    console.error('AI analysis failed:', error);
    return NextResponse.json({ error: 'AI 분석 실패' }, { status: 500 });
  }
}
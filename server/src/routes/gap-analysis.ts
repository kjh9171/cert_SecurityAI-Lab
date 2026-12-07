import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { meetsPlan } from '../lib/plan-guard';
import { requireSession } from '../middleware/auth';

const gapAnalysis = new Hono();

gapAnalysis.use('*', requireSession);

// GET /api/gap-analysis/latest
gapAnalysis.get('/latest', async (c) => {
  const user = c.get('user');

  if (!meetsPlan(user.plan, 'PRO')) {
    return c.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, 403);
  }

  try {
    const latest = await prisma.gapAnalysisResult.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!latest) {
      return c.json({
        message: '아직 갭분석 결과가 없습니다.',
        result: null,
      });
    }

    return c.json({
      result: {
        ...latest,
        categoryScores: latest.categoryScores ? JSON.parse(latest.categoryScores) : {},
        controlResults: latest.controlResults ? JSON.parse(latest.controlResults) : {},
      },
    });
  } catch (error) {
    console.error('[GapAnalysis Latest Error]', error);
    return c.json({
      message: '갭분석 결과 조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

export default gapAnalysis;

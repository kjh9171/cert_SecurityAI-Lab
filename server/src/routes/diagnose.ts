import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { analyzeScanContent } from '../lib/ai.js';
import { requireSession } from '../middleware/auth.js';

const diagnose = new Hono();

diagnose.use('*', requireSession);

diagnose.post('/', async (c) => {
  const user = c.get('user');

  const body = await c.req.json().catch(() => ({}));
  const { scanData, fileName } = body as {
    scanData: Record<string, unknown> | string;
    fileName?: string;
    assetId?: string;
  };

  if (!scanData) {
    return c.json({ message: '스캔 데이터가 없습니다.' }, 400);
  }

  const content = typeof scanData === 'string' ? scanData : JSON.stringify(scanData);
  const name = fileName || `scan-${Date.now()}.json`;

  // 1) 진단 실행 레코드 생성 (즉시 반환용)
  const run = await prisma.diagnosticRun.create({
    data: {
      userId: user.id,
      status: 'IN_PROGRESS',
      scanData: (typeof scanData === 'string' ? { raw: scanData } : scanData) as Prisma.InputJsonValue,
    },
  });

  // 2) 백그라운드에서 AI 분석 실행 (응답 차단 안 함)
  (async () => {
    try {
      const analysis = await analyzeScanContent(content, name);

      if (analysis.isValid === false || analysis.summary === 'INVALID_FILE_TYPE') {
        await prisma.diagnosticRun.update({
          where: { id: run.id },
          data: {
            status: 'FAILED',
            errorMsg: analysis.errorMessage || '유효하지 않은 파일 형식입니다.',
          },
        });
        return;
      }

      // 분석 성공 → 결과 저장
      await prisma.diagnosticRun.update({
        where: { id: run.id },
        data: {
          status: 'COMPLETED',
          aiReport: {
            score: analysis.score,
            critical: analysis.critical,
            high: analysis.high,
            medium: analysis.medium,
            low: analysis.low,
            summary: analysis.summary,
            findings: analysis.findings,
          },
        },
      });
    } catch (e) {
      await prisma.diagnosticRun.update({
        where: { id: run.id },
        data: {
          status: 'FAILED',
          errorMsg: e instanceof Error ? e.message : 'AI 분석 중 오류가 발생했습니다.',
        },
      });
    }
  })();

  // 3) 즉시 runId 반환 (클라이언트는 이 ID로 폴링)
  return c.json({ runId: run.id });
});

diagnose.get('/status/:id', async (c) => {
  const user = c.get('user');

  const id = c.req.param('id');
  const run = await prisma.diagnosticRun.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      status: true,
      aiReport: true,
      errorMsg: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!run) {
    return c.json({ message: '진단 실행을 찾을 수 없습니다.' }, 404);
  }

  // 소유자 확인
  if (run.userId !== user.id && user.role !== 'ADMIN') {
    return c.json({ message: '접근 권한이 없습니다.' }, 403);
  }

  return c.json({
    runId: run.id,
    status: run.status,
    aiReport: run.aiReport,
    errorMsg: run.errorMsg,
    createdAt: run.createdAt.toISOString(),
    updatedAt: run.updatedAt.toISOString(),
  });
});

export default diagnose;

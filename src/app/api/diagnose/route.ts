import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { analyzeScanContent } from '@/lib/ai';
import type { Prisma } from '@prisma/client';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { scanData, fileName, assetId } = body as {
    scanData: Record<string, unknown> | string;
    fileName?: string;
    assetId?: string;
  };

  if (!scanData) {
    return NextResponse.json({ message: '스캔 데이터가 없습니다.' }, { status: 400 });
  }

  const content = typeof scanData === 'string' ? scanData : JSON.stringify(scanData);
  const name = fileName || `scan-${Date.now()}.json`;

  // 1) 진단 실행 레코드 생성 (즉시 반환용)
  const run = await prisma.diagnosticRun.create({
    data: {
      userId: session.user.id,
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
  return NextResponse.json({ runId: run.id });
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { analyzeChecklistResults } from '@/lib/ai';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { items, assetId, targetName } = body as {
      items: Array<{
        order: number;
        checkItem: string;
        importance: '상' | '중' | '하';
        checkStandard: string;
        result: 'PASS' | 'FAIL' | 'NA' | null;
      }>;
      assetId?: string;
      targetName?: string;
    };

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: '점검 항목 데이터가 없습니다.' }, { status: 400 });
    }

    // Analyze checklist results
    const analysis = analyzeChecklistResults(items);

    // Get asset if provided
    const asset = assetId ? await prisma.asset.findUnique({ where: { id: assetId } }) : null;
    const name = targetName || asset?.name || 'Unix 서버 보안 점검';

    // Create scan upload record
    const scanUpload = await prisma.scanUpload.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        fileName: `checklist-${Date.now()}.json`,
        originalName: `${name} 점검 결과`,
        status: 'analyzed',
        score: analysis.score,
        critical: analysis.critical,
        high: analysis.high,
        medium: analysis.medium,
        low: analysis.low,
        rawResult: JSON.stringify({ checklistItems: items }),
        findings: JSON.stringify(analysis.findings),
      },
    });

    // Create report
    const report = await prisma.report.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        title: `${name} 보안 점검 보고서`,
        type: 'detailed',
        content: JSON.stringify({
          scanUploadId: scanUpload.id,
          summary: {
            score: analysis.score,
            critical: analysis.critical,
            high: analysis.high,
            medium: analysis.medium,
            low: analysis.low,
          },
          findings: analysis.findings,
          checklistItems: items.map((i) => ({
            order: i.order,
            checkItem: i.checkItem,
            importance: i.importance,
            standard: i.checkStandard,
            result: i.result,
          })),
          target: name,
          scannedAt: new Date().toISOString(),
          source: 'security_checklist',
        }),
        status: 'draft',
        version: '1.0',
      },
    });

    return NextResponse.json({
      scan: {
        id: scanUpload.id,
        fileName: scanUpload.fileName,
        originalName: scanUpload.originalName,
        status: scanUpload.status,
        score: scanUpload.score,
        critical: scanUpload.critical,
        high: scanUpload.high,
        medium: scanUpload.medium,
        low: scanUpload.low,
        findings: analysis.findings,
        createdAt: scanUpload.createdAt.toISOString(),
      },
      reportId: report.id,
    });
  } catch (error) {
    return NextResponse.json({
      message: '보고서 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

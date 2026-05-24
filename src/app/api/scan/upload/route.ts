import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendMail } from '@/lib/mailer';
import { analyzeScanContent } from '@/lib/ai';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const assetId = formData.get('assetId') as string | null;
  if (!file) {
    return NextResponse.json({ message: '파일이 없습니다.' }, { status: 400 });
  }

  if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
    return NextResponse.json({ message: 'JSON 또는 TXT 파일만 업로드 가능합니다.' }, { status: 400 });
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const fileContent = fileBuffer.toString('utf-8');

  // Analyze the file content using AI (falls back to basic parsing)
  const analysis = await analyzeScanContent(fileContent, file.name);

  try {
    const scanUpload = await prisma.scanUpload.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        fileName: file.name,
        originalName: file.name,
        status: 'analyzed',
        score: analysis.score,
        critical: analysis.critical,
        high: analysis.high,
        medium: analysis.medium,
        low: analysis.low,
        rawResult: JSON.stringify({ raw: fileContent.slice(0, 50000) }),
        findings: JSON.stringify(analysis.findings),
      },
    });

    // 자동 보고서 생성
    const asset = assetId ? await prisma.asset.findUnique({ where: { id: assetId } }) : null;

    // Send notification emails upon scan completion
    try {
      const user = await prisma.user.findUnique({ where: { id: session.user.id } });
      if (user && user.email) {
        await sendMail(
          user.email,
          `Scan Completed: ${asset?.name || file.name}`,
          `<p>Your scan for <strong>${asset?.name || file.name}</strong> has completed.</p>`
        );
        if (analysis.critical > 0 || analysis.high > 0) {
          await sendMail(
            user.email,
            `High/Critical Vulnerabilities Found`,
            `<p>Scan found ${analysis.critical} critical and ${analysis.high} high vulnerabilities on <strong>${asset?.name || file.name}</strong>.</p>`
          );
        }
      }
    } catch (e) {
      console.error('Notification send failed:', e);
    }

    await prisma.report.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        title: `${asset?.name || file.name} 진단 보고서`,
        type: 'summary',
        content: JSON.stringify({
          summary: {
            score: analysis.score,
            critical: analysis.critical,
            high: analysis.high,
            medium: analysis.medium,
            low: analysis.low,
            summary: analysis.summary,
          },
          findings: analysis.findings,
          target: file.name,
          scannedAt: new Date().toISOString(),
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
        aiAnalysis: analysis.summary,
        createdAt: scanUpload.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return NextResponse.json({
      message: '업로드 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

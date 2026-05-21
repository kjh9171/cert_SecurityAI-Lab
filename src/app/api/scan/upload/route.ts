import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendMail } from '@/lib/mailer';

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
  
  let scanData: Record<string, unknown>;
  let findings: unknown = [];
  let target = file.name;
  let score = 0;
  let critical = 0;
  let high = 0;
  let medium = 0;
  let low = 0;

  try {
    scanData = JSON.parse(fileContent);
    const summary = scanData.summary as Record<string, unknown> | undefined;
    findings = scanData.findings || [];
    target = (scanData.target as string) || file.name;
    score = (summary?.score as number) || 0;
    critical = (summary?.critical as number) || 0;
    high = (summary?.high as number) || 0;
    medium = (summary?.medium as number) || 0;
    low = (summary?.low as number) || 0;
  } catch {
    scanData = { raw: fileContent };
    findings = [];
  }

  try {
    const scanUpload = await prisma.scanUpload.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        fileName: file.name,
        originalName: target,
        status: 'analyzed',
        score,
        critical,
        high,
        medium,
        low,
        rawResult: JSON.stringify(scanData),
        findings: JSON.stringify(findings),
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
            `Scan Completed: ${asset?.name || target}`,
            `<p>Your scan for <strong>${asset?.name || target}</strong> has completed.</p>`
          );
          if (critical > 0 || high > 0) {
            await sendMail(
              user.email,
              `High/Critical Vulnerabilities Found` ,
              `<p>Scan found ${critical} critical and ${high} high vulnerabilities on <strong>${asset?.name || target}</strong>.</p>`
            );
          }
        }
      } catch (e) {
        // ignore but log
        console.error('Notification send failed:', e);
      }
    await prisma.report.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        title: `${asset?.name || target} 진단 보고서`,
        type: 'summary',
        content: JSON.stringify({
          summary: { score, critical, high, medium, low },
          findings,
          target,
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
        findings,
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

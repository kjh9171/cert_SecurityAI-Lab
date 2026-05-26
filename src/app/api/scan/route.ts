import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { checkDiagnosticLimit } from '@/lib/plan-guard';
import { basicAnalyze } from '@/lib/ai';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const limitCheck = await checkDiagnosticLimit(session.user.id);
  if (!limitCheck.allowed) {
    return NextResponse.json({
      message: limitCheck.reason || '이용 가능한 진단 횟수를 초과했습니다.',
      upgrade: true,
    }, { status: 403 });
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
  
  const analysis = basicAnalyze(fileContent);

  if (analysis.isValid === false || analysis.summary === 'INVALID_FILE_TYPE') {
    return NextResponse.json({
      message: analysis.errorMessage || '올바른 서버 점검 결과 또는 시스템 설정 파일이 아닙니다. 서버 점검을 수행한 결과를 업로드해 주세요.',
    }, { status: 400 });
  }

  let scanData: Record<string, unknown>;
  try {
    scanData = JSON.parse(fileContent);
  } catch {
    scanData = { raw: fileContent };
  }

  const findings = analysis.findings;
  const target = (scanData.target as string) || file.name;
  const score = analysis.score;
  const critical = analysis.critical;
  const high = analysis.high;
  const medium = analysis.medium;
  const low = analysis.low;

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

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const uploads = await prisma.scanUpload.findMany({
    where: { userId: session.user.id },
    select: {
      id: true, fileName: true, originalName: true, status: true, score: true, critical: true, high: true, medium: true, low: true, findings: true, createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  const scans = uploads.map((u) => ({
    id: u.id,
    fileName: u.fileName,
    originalName: u.originalName,
    status: u.status,
    score: u.score,
    critical: u.critical,
    high: u.high,
    medium: u.medium,
    low: u.low,
    findings: u.findings ? JSON.parse(u.findings) : [],
    asset: null,
    createdAt: u.createdAt.toISOString(),
  }));

return NextResponse.json({ scans });
}

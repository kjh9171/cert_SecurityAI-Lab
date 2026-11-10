import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendMail } from '@/lib/mailer';
import { analyzeScanContent } from '@/lib/ai';
import { checkDiagnosticLimit } from '@/lib/plan-guard';
import { logActivity } from '@/lib/activity';
import { sendTelegramAlert } from '@/lib/telegram';
import { notifyDiagnosticComplete } from '@/lib/notifications';
import { extractOSInfo, searchRelatedCVEs, saveCVEFindings, generateCVEFindingSummary } from '@/lib/cve-analyzer';
import { generateUnifiedReport } from '@/lib/services/report-generator';
import { extractKisaFindingRowsFromJson } from '@/lib/services/kisa-parser';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['application/json', 'text/plain', 'application/octet-stream'];
const ALLOWED_EXTENSIONS = ['.json', '.txt'];

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const limitCheck = await checkDiagnosticLimit(session.user.id);
  if (!limitCheck.allowed) {
    return NextResponse.json({
      message: 'Free 플랜은 진단 1회까지 가능합니다. Pro 플랜으로 업그레이드하세요.',
      code: 'PLAN_LIMIT',
    }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const assetId = formData.get('assetId') as string | null;
  if (!file) {
    return NextResponse.json({ message: '파일이 없습니다.' }, { status: 400 });
  }

  const fileName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_EXTENSIONS.some(ext => fileName.endsWith(ext));
  if (!hasValidExtension) {
    return NextResponse.json({
      message: `허용되지 않는 파일 형식입니다. ${ALLOWED_EXTENSIONS.join(', ')} 파일만 업로드 가능합니다.`,
    }, { status: 400 });
  }

  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type)) {
    return NextResponse.json({
      message: '파일 형식이 올바르지 않습니다. 텍스트 또는 JSON 파일만 업로드 가능합니다.',
    }, { status: 400 });
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({
      message: `파일 크기가 너무 큽니다. 최대 ${MAX_FILE_SIZE / 1024 / 1024}MB까지 업로드 가능합니다. (현재: ${(file.size / 1024 / 1024).toFixed(1)}MB)`,
    }, { status: 400 });
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  if (fileName.endsWith('.json')) {
    try {
      const preview = fileBuffer.toString('utf-8').trim();
      if (preview.length === 0) {
        return NextResponse.json({ message: '파일이 비어 있습니다.' }, { status: 400 });
      }
      JSON.parse(preview);
    } catch {
      return NextResponse.json({
        message: 'JSON 파일 형식이 올바르지 않습니다. 유효한 JSON 형식의 파일을 업로드해주세요.',
      }, { status: 400 });
    }
  }

  const fileContent = fileBuffer.toString('utf-8');

  const analysis = await analyzeScanContent(fileContent, file.name);

  if (analysis.isValid === false || analysis.summary === 'INVALID_FILE_TYPE') {
    return NextResponse.json({
      message: analysis.errorMessage || '올바른 서버 점검 결과 또는 시스템 설정 파일이 아닙니다. 서버 점검을 수행한 결과를 업로드해 주세요.',
      code: 'INVALID_FILE_TYPE',
    }, { status: 400 });
  }

  const osInfo = extractOSInfo(fileContent);
  const relatedCVEs = await searchRelatedCVEs(
    osInfo,
    (analysis.findings || []).map((f) => String((f as { title?: unknown }).title || ''))
  );
  const cveSummary = generateCVEFindingSummary(relatedCVEs);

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
        rawResult: JSON.stringify({ raw: fileContent.slice(0, 50000), osInfo }),
        findings: JSON.stringify(analysis.findings),
      },
    });

    const asset = assetId ? await prisma.asset.findUnique({ where: { id: assetId } }) : null;

    // Create Vulnerability records from findings for remediation tracking
    if (analysis.findings && analysis.findings.length > 0) {
      const vulnerabilityData = (analysis.findings as Array<Record<string, unknown>>).map((finding, index) => ({
        scanUploadId: scanUpload.id,
        cveId: (finding.cveId as string | undefined) || null,
        title: (finding.title as string | undefined) || `취약점 ${index + 1}`,
        description: (finding.description as string | undefined) || null,
        impact: (finding.impact as string | undefined) || null,
        recommendation: (finding.recommendation as string | undefined) || null,
        severity: (finding.severity as string | undefined) || 'medium',
        effort: (finding.effort as string | undefined) || null,
        estimatedTime: (finding.estimatedTime as string | undefined) || null,
        assetName: asset?.name || null,
        remediationStatus: 'PENDING',
      }));
      
      await prisma.vulnerability.createMany({
        data: vulnerabilityData,
        skipDuplicates: true,
      });
    }

    try {
      const { codes: kisaControlCodes, rows: kisaFindingRows } =
        extractKisaFindingRowsFromJson(fileContent);
      if (kisaControlCodes.length > 0) {
        const kisaControls = await prisma.kisaControl.findMany({
          where: { code: { in: kisaControlCodes } },
          select: { id: true, code: true },
        });
        const codeToId = new Map(kisaControls.map((kc) => [kc.code, kc.id]));
        const findingRows = kisaFindingRows
          .filter((f) => codeToId.has(f.controlCode))
          .map((f) => ({
            scanUploadId: scanUpload.id,
            controlCode: f.controlCode,
            controlName: f.controlName,
            category: f.category,
            severity: f.severity,
            title: f.title,
            description: f.description,
            recommendation: f.recommendation,
            evidence: f.evidence,
            status: f.status,
            scriptName: f.scriptName,
            kisaControlId: codeToId.get(f.controlCode) || null,
          }));
        if (findingRows.length > 0) {
          await prisma.finding.createMany({ data: findingRows });
        }
      }
    } catch (parseErr) {
      if (!(parseErr instanceof SyntaxError)) {
        console.warn('[scan/upload] KISA 파싱 실패 (무시):', parseErr);
      }
    }

    await saveCVEFindings(session.user.id, scanUpload.id, relatedCVEs, osInfo);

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

    // 활동 로그 기록
    await logActivity({
      userId: session.user.id,
      type: 'SCAN_UPLOAD',
      action: '진단 결과 업로드',
      target: `점수: ${analysis.score}점, 치명: ${analysis.critical}, 높음: ${analysis.high}`,
    });

    // Send Telegram alert for critical scan findings
    if (analysis.critical > 0 || analysis.high > 0) {
      const userName = session.user.name || session.user.email || '알 수 없음';
      sendTelegramAlert(
        `🚨 <b>취약점 발견 알림</b>\n\n👤 사용자: ${userName}\n📄 파일: ${file.name}\n📊 점수: ${analysis.score}점\n🔴 치명: ${analysis.critical}건\n🟠 높음: ${analysis.high}건\n🔵 보통: ${analysis.medium}건\n⚪ 낮음: ${analysis.low}건\n\n⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`
      ).catch(() => {});
    }

    // Create in-app notification for diagnostic completion
    try {
      await notifyDiagnosticComplete(
        session.user.id,
        scanUpload.id,
        asset?.name || file.name
      );
    } catch {
      // 알림 생성 실패는 주요 로직에 영향 없음
    }

    let unifiedReportContent: Record<string, unknown> = {};
    try {
      const unifiedReport = await generateUnifiedReport({
        scanUploadId: scanUpload.id,
        targetName: asset?.name || file.name,
        assetType: asset?.type || 'SERVER',
        assetAddress: asset?.address || '',
      });
      unifiedReportContent = {
        scanUploadId: scanUpload.id,
        reportId: unifiedReport.reportId,
        title: unifiedReport.title,
        targetName: unifiedReport.targetName,
        assetType: unifiedReport.assetType,
        assetAddress: unifiedReport.assetAddress,
        diagnosisDate: unifiedReport.diagnosisDate,
        score: unifiedReport.score,
        complianceRate: unifiedReport.complianceRate,
        totalItems: unifiedReport.totalItems,
        passedItems: unifiedReport.passedItems,
        failedItems: unifiedReport.failedItems,
        naItems: unifiedReport.naItems,
        severityCounts: unifiedReport.severityCounts,
        checkResults: unifiedReport.checkResults,
        ismsMappings: unifiedReport.ismsMappings,
        remediationList: unifiedReport.remediationList,
        cveAnalysis: {
          total: cveSummary.total,
          critical: cveSummary.critical,
          high: cveSummary.high,
          medium: cveSummary.medium,
          low: cveSummary.low,
          topCVEs: cveSummary.topCVEs,
        },
        osInfo,
        target: file.name,
        findings: analysis.findings,
        scannedAt: new Date().toISOString(),
        generatedAt: unifiedReport.generatedAt,
        overallAssessment: analysis.summary || '',
      };
    } catch {
      // Fallback: 기본 포맷으로 생성
      unifiedReportContent = {
        scanUploadId: scanUpload.id,
        summary: {
          score: analysis.score,
          critical: analysis.critical,
          high: analysis.high,
          medium: analysis.medium,
          low: analysis.low,
        },
        findings: analysis.findings,
        target: file.name,
        scannedAt: new Date().toISOString(),
        osInfo,
        cveAnalysis: {
          total: cveSummary.total,
          critical: cveSummary.critical,
          high: cveSummary.high,
          medium: cveSummary.medium,
          low: cveSummary.low,
          topCVEs: cveSummary.topCVEs,
        },
      };
    }

    await prisma.report.create({
      data: {
        userId: session.user.id,
        assetId: assetId || null,
        title: `${asset?.name || file.name} 진단 보고서`,
        type: 'vulnerability_assessment',
        content: JSON.stringify(unifiedReportContent),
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
        cveAnalysis: {
          total: cveSummary.total,
          critical: cveSummary.critical,
          high: cveSummary.high,
          topCVEs: cveSummary.topCVEs.slice(0, 5),
        },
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

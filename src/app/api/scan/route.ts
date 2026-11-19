import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { checkDiagnosticLimit } from '@/lib/plan-guard';
import { basicAnalyze } from '@/lib/ai';
import { createHash } from 'crypto';
import { sanitizeObject, sanitizeText } from '@/lib/sanitize';
import { resolveWorkspace, WorkspaceError, canWrite } from '@/lib/grc/tenancy';
import { grcScanUploadSuccessesTotal } from '@/lib/metrics';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const limitCheck = await checkDiagnosticLimit(session.user.id);
  if (!limitCheck.allowed) {
    return NextResponse.json({
      message: limitCheck.reason || '이용 가능한 진단 횟수를 초과했습니다.',
      code: limitCheck.code || 'SCAN_LIMIT_REACHED',
      used: limitCheck.used,
      max: limitCheck.max,
      upgrade: true,
    }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const assetId = formData.get('assetId') as string | null;
  const rawOrgId = formData.get('organizationId');
  const organizationIdParam = typeof rawOrgId === 'string' && rawOrgId.trim() ? rawOrgId.trim() : undefined;
  if (!file) {
    return NextResponse.json({ message: '파일이 없습니다.' }, { status: 400 });
  }

  // 조직 소유 진단으로 등록하려면 멤버십 + 쓰기 권한 필요
  let organizationId: string | null = null;
  if (organizationIdParam) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId: organizationIdParam });
      if (!canWrite(ws)) {
        return NextResponse.json({ message: '조직 진단을 등록할 권한이 없습니다.' }, { status: 403 });
      }
      organizationId = ws.organizationId;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return NextResponse.json({ message: error.message }, { status: 403 });
      }
      throw error;
    }
  }

  if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
    return NextResponse.json({ message: 'JSON 또는 TXT 파일만 업로드 가능합니다.' }, { status: 400 });
  }

  if (organizationId && assetId) {
    const asset = await prisma.asset.findFirst({
      where: { id: assetId, organizationId },
      select: { id: true },
    });
    if (!asset) {
      return NextResponse.json({ message: '지정한 자산은 해당 조직 소속이 아닙니다.' }, { status: 400 });
    }
  }

  const MAX_SCAN_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  if (file.size > MAX_SCAN_FILE_SIZE) {
    return NextResponse.json({ message: '파일 크기는 20MB를 초과할 수 없습니다.' }, { status: 413 });
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const fileContent = fileBuffer.toString('utf-8');
  
  // Compute SHA256 hash for integrity verification
  const fileHash = createHash('sha256').update(fileBuffer).digest('hex');
  
  // Check for duplicate uploads
  const existingUpload = await prisma.scanUpload.findUnique({
    where: { fileHash },
    select: { id: true, createdAt: true },
  });
  
  if (existingUpload) {
    return NextResponse.json({
      message: '이미 업로드된 파일입니다. (중복 방지)',
      duplicate: true,
      existingUploadId: existingUpload.id,
      existingUploadDate: existingUpload.createdAt.toISOString(),
    }, { status: 409 });
  }
  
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
  
  // Sanitize findings to prevent XSS
  const sanitizedFindings = sanitizeObject(findings);
  
  // Sanitize scan data and target
  const sanitizedScanData = sanitizeObject(scanData);
  const target = sanitizeText((sanitizedScanData.target as string) || file.name);
  const score = analysis.score;
  const critical = analysis.critical;
  const high = analysis.high;
  const medium = analysis.medium;
  const low = analysis.low;

  // Build scan result mappings before transaction (read-only, no rollback needed)
  const buildScanResults = async () => {
    const vulnMappings = await prisma.vulnISMSMapping.findMany({
      select: { checkId: true, controlId: true, impactLevel: true },
    });

    const mappingByCheckId = new Map<string, Array<{ controlId: string; impactLevel: string }>>();
    for (const mapping of vulnMappings) {
      if (!mappingByCheckId.has(mapping.checkId)) {
        mappingByCheckId.set(mapping.checkId, []);
      }
      mappingByCheckId.get(mapping.checkId)!.push({
        controlId: mapping.controlId,
        impactLevel: mapping.impactLevel,
      });
    }

    const scanResults: Array<{
      userId: string;
      scanUploadId: string;
      complianceItemId: string;
      linkageType: string;
      relevanceScore: number;
      impactAnalysis: string | null;
      recommendation: string | null;
    }> = [];

    const processedPairs = new Set<string>();
    const controlIdsToLookup = new Set<string>();

    // 1st pass: collect all unique controlIds
    for (const finding of sanitizedFindings) {
      const codeMatch = (finding.title as string)?.match(/^\[([^\]]+)\]/);
      const findingCode = codeMatch ? codeMatch[1] : null;
      if (!findingCode) continue;

      const matchedMappings = mappingByCheckId.get(findingCode) || [];
      for (const matched of matchedMappings) {
        const pairKey = `${findingCode}-${matched.controlId}`;
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);
        controlIdsToLookup.add(matched.controlId);
      }
    }

    // Batch lookup all controls at once (N+1 → 1 query)
    const existingControls = new Set<string>();
    if (controlIdsToLookup.size > 0) {
      const controls = await prisma.iSMSControl.findMany({
        where: { code: { in: Array.from(controlIdsToLookup) } },
        select: { code: true },
      });
      controls.forEach((c) => existingControls.add(c.code));
    }

    // 2nd pass: build scanResults from matched data
    const severityScores: Record<string, number> = {
      critical: 1.0, high: 0.75, medium: 0.5, low: 0.25,
    };

    processedPairs.clear();
    for (const finding of sanitizedFindings) {
      const codeMatch = (finding.title as string)?.match(/^\[([^\]]+)\]/);
      const findingCode = codeMatch ? codeMatch[1] : null;
      if (!findingCode) continue;

      const matchedMappings = mappingByCheckId.get(findingCode) || [];
      for (const matched of matchedMappings) {
        const pairKey = `${findingCode}-${matched.controlId}`;
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);
        if (!existingControls.has(matched.controlId)) continue;

        const severity = (finding.severity as string)?.toLowerCase() || 'medium';
        const relevanceScore = severityScores[severity] || 0.5;

        scanResults.push({
          userId: session.user.id,
          scanUploadId: '', // filled inside transaction
          complianceItemId: matched.controlId,
          linkageType: 'direct',
          relevanceScore,
          impactAnalysis: finding.description as string || null,
          recommendation: finding.recommendation as string || null,
        });
      }
    }
    return { scanResults, findings: sanitizedFindings };
  };

  const asset = assetId ? await prisma.asset.findUnique({ where: { id: assetId } }) : null;
  const { scanResults } = await buildScanResults();

  try {
    // Atomic transaction: scan upload + results + report all succeed or all rollback
    const scanUpload = await prisma.$transaction(async (tx) => {
      const upload = await tx.scanUpload.create({
        data: {
          userId: session.user.id,
          organizationId,
          assetId: assetId || null,
          fileName: file.name,
          originalName: target,
          status: 'analyzed',
          score,
          critical,
          high,
          medium,
          low,
          rawResult: JSON.stringify(sanitizedScanData),
          findings: JSON.stringify(sanitizedFindings),
          fileHash,
        },
      });

      if (scanResults.length > 0) {
        await tx.scanResult.createMany({
          data: scanResults.map((r) => ({ ...r, scanUploadId: upload.id })),
          skipDuplicates: true,
        });
      }

      await tx.report.create({
        data: {
          userId: session.user.id,
          assetId: assetId || null,
          title: `${asset?.name || target} 진단 보고서`,
          type: 'summary',
          content: JSON.stringify({
            scanUploadId: upload.id,
            summary: { score, critical, high, medium, low },
            findings: sanitizedFindings,
            target,
            scannedAt: new Date().toISOString(),
          }),
          status: 'draft',
        },
      });

      // Create Vulnerability records from findings for remediation tracking
      if (sanitizedFindings && sanitizedFindings.length > 0) {
        const vulnerabilityData = sanitizedFindings.map((finding: any, index: number) => ({
          scanUploadId: upload.id,
          cveId: finding.cveId || null,
          title: finding.title || `취약점 ${index + 1}`,
          description: finding.description || null,
          impact: finding.impact || null,
          recommendation: finding.recommendation || null,
          severity: finding.severity || 'medium',
          effort: finding.effort || null,
          estimatedTime: finding.estimatedTime || null,
          assetName: asset?.name || null,
          remediationStatus: 'PENDING',
        }));
        
        await tx.vulnerability.createMany({
          data: vulnerabilityData,
          skipDuplicates: true,
        });
      }

      return upload;
    });

    grcScanUploadSuccessesTotal.inc();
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
        findings: sanitizedFindings,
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

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '50')));
  const skip = (page - 1) * pageSize;

  const organizationId = searchParams.get('organizationId') ?? undefined;
  let listWhere: Record<string, unknown> = { userId: session.user.id };
  if (organizationId) {
    try {
      const ws = await resolveWorkspace(session.user.id, { organizationId });
      listWhere = ws.organizationId ? { organizationId: ws.organizationId } : listWhere;
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return NextResponse.json({ message: error.message }, { status: 403 });
      }
      throw error;
    }
  }

  const [uploads, totalCount] = await Promise.all([
    prisma.scanUpload.findMany({
      where: listWhere,
      select: {
        id: true, fileName: true, originalName: true, status: true, score: true, 
        critical: true, high: true, medium: true, low: true, findings: true, 
        assetId: true, createdAt: true, fileHash: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: pageSize,
    }),
    prisma.scanUpload.count({ where: listWhere }),
  ]);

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
    assetId: u.assetId,
    createdAt: u.createdAt.toISOString(),
    fileHash: u.fileHash,
  }));

  // 자산별로 그룹화
  const assetGroups: Record<string, {
    assetId: string | null;
    assetName: string;
    scans: typeof scans;
    totalScans: number;
    firstScan: typeof scans[0] | null;
    latestScan: typeof scans[0] | null;
    improvement: { score: number; critical: number; high: number } | null;
  }> = {};

  for (const scan of scans) {
    const key = scan.assetId || `no-asset-${scan.id}`;
    const assetName = scan.originalName || '알 수 없는 자산';
    
    if (!assetGroups[key]) {
      assetGroups[key] = {
        assetId: scan.assetId,
        assetName,
        scans: [],
        totalScans: 0,
        firstScan: null,
        latestScan: null,
        improvement: null,
      };
    }
    
    assetGroups[key].scans.push(scan);
    assetGroups[key].totalScans++;
  }

  // 각 그룹에서 최초/최신 진단 및 개선율 계산
  for (const key of Object.keys(assetGroups)) {
    const group = assetGroups[key];
    // 시간순 정렬 (오래된 순)
    group.scans.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    
    group.firstScan = group.scans[0];
    group.latestScan = group.scans[group.scans.length - 1];
    
    // 개선율 계산 (최초 vs 최신)
    if (group.scans.length >= 2) {
      const first = group.firstScan!;
      const latest = group.latestScan!;
      group.improvement = {
        score: (latest.score || 0) - (first.score || 0),
        critical: (first.critical || 0) - (latest.critical || 0),
        high: (first.high || 0) - (latest.high || 0),
      };
    }
  }

  return NextResponse.json({ 
    scans,
    assetGroups: Object.values(assetGroups),
    pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) },
  });
}
